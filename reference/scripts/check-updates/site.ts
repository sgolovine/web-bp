import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import type { Release } from '../../src/update/types.ts';
import { SHELL, SITE_DIR } from '../build-sw/const.ts';
import { START_PATH, TEXT, TYPES } from './const.ts';
import type { Site } from './types.ts';
import { asVersion, builtPath } from './util.ts';

/**
 * Serves the one production build in dist/client the way the host does, as whichever version
 * is live: `deploy` changes the version under an open app without a second build. A path that
 * is no file gets the shell, as on Cloudflare Pages.
 */
export async function startSite(built: string, releases: readonly Release[]): Promise<Site> {
  // the server's only state: which version is live, and which paths fail on purpose
  const live = { releases };
  const broken = new Set<string>();
  const server = createServer((request, response) => {
    const version = live.releases[0]?.version ?? built;
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    // never from the build's own file: the notes are what a deploy changes
    if (pathname === '/releases.json') {
      response.writeHead(200, { 'content-type': TYPES['.json'] });
      response.end(JSON.stringify(live.releases));
      return;
    }
    if (broken.has(pathname)) {
      response.writeHead(500);
      response.end();
      return;
    }
    // an asset of another version is gone, so it gets the shell, like any unknown path
    const file = join(SITE_DIR, builtPath(pathname, version));
    const found = existsSync(file) && statSync(file).isFile() ? file : join(SITE_DIR, SHELL);
    const extension = extname(found);
    response.writeHead(200, { 'content-type': TYPES[extension] ?? 'text/plain' });
    response.end(
      TEXT.has(extension)
        ? asVersion(readFileSync(found, 'utf8'), built, version)
        : readFileSync(found),
    );
  });
  // port 0: any free port, so the scenarios run side by side and beside a dev server
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    // localhost, not 127.0.0.1: both are secure contexts, and this is what a developer types
    url: `http://localhost:${port}${START_PATH}`,
    deploy: (next) => {
      // biome-ignore lint/plugin/no-reassignment: the one thing that changes under an open app
      live.releases = next;
    },
    // the worker's install fetches the shell, so failing it fails the whole download
    breakDownloads: (next) => {
      if (next) {
        broken.add(`/${SHELL}`);
      } else {
        broken.delete(`/${SHELL}`);
      }
    },
    close: () => {
      server.closeAllConnections();
      if (server.listening) {
        server.close();
      }
    },
  };
}

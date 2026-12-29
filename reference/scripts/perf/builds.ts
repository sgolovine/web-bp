import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';
import { SITE_DIR } from '../build-sw/const.ts';

export const git = (...args: string[]): string =>
  execFileSync('git', args, { encoding: 'utf8' }).trim();

/**
 * Stops unless this folder is the root of its repository: the base is built from a clone of
 * `.`, at the clone's root, so an app in a subfolder of a larger repository can't be measured.
 */
export function assertAtRoot(): void {
  if (realpathSync(git('rev-parse', '--show-toplevel')) !== realpathSync(process.cwd())) {
    throw new Error("Run it from the repository's root: the base is built from a clone of it");
  }
}

/** Builds the app in `root` for production and serves the result on a free loopback port. */
async function serve(root: string) {
  execFileSync('pnpm', ['build'], { cwd: root, stdio: 'inherit' });
  return preview({
    root,
    // only a static server for the folder: the app's own config would start its plugins
    configFile: false,
    build: { outDir: SITE_DIR },
    preview: { host: '127.0.0.1', port: 0 },
  });
}

/** The address of a server from `serve`, without the slash at its end. */
function originOf(server: Awaited<ReturnType<typeof serve>>): string {
  const [url] = server.resolvedUrls?.local ?? [];
  if (!url) {
    throw new Error('The preview server has no address');
  }
  return url.slice(0, -1);
}

/**
 * Builds and serves both sides, runs `run` with their addresses and gives back what it returns,
 * and cleans up whatever happens. The candidate is the working tree as it is, uncommitted edits
 * included, built in place. The base is built in a clone of this repository in the temp folder,
 * with the dependencies its own lockfile names; this checkout's branches, index and files are
 * not touched. The clone runs the base's install and build scripts, so choose a base you trust.
 */
export async function withBuilds<Result>(
  base: string,
  run: (origins: { base: string; candidate: string }) => Promise<Result>,
): Promise<Result> {
  const directory = mkdtempSync(join(tmpdir(), 'starter-perf-'));
  try {
    // `--shared` borrows this repository's objects, so the clone costs no download and no disk
    git('clone', '--quiet', '--shared', '--no-checkout', '.', directory);
    git('-C', directory, 'checkout', '--quiet', '--detach', base);
    execFileSync('pnpm', ['install', '--frozen-lockfile'], { cwd: directory, stdio: 'inherit' });
    const baseline = await serve(directory);
    try {
      const candidate = await serve(process.cwd());
      try {
        return await run({ base: originOf(baseline), candidate: originOf(candidate) });
      } finally {
        await candidate.close();
      }
    } finally {
      await baseline.close();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

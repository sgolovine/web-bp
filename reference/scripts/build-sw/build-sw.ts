/**
 * Writes the service worker dist/client/sw.js after `vite build`:
 *
 *   tsx scripts/build-sw/build-sw.ts
 *
 * `pnpm build` runs it, last. It is a separate step because vite-plugin-pwa writes no sw.js in
 * a TanStack Start build, and because the prerendered dist/client/index.html is written after
 * the client build: only a step that runs after `vite build` sees the whole site.
 *
 * Any Workbox warning (such as a file too large to precache) fails the build, since that file
 * would be missing offline.
 */
import { globSync, readFileSync } from 'node:fs';
import { generateSW } from 'workbox-build';
import { FIRST_VISIT_CHUNK, NEVER_PRECACHED, SHELL, SITE_DIR, SW_OPTIONS } from './const.ts';

try {
  // The first-visit page is left out of the precache by the name of its file. With no such
  // file, the page was renamed, or is no longer a chunk of its own: it would then be precached
  // under another name, for users who never see it, and every check below would still pass.
  if (globSync(`${FIRST_VISIT_CHUNK}*`, { cwd: SITE_DIR }).length === 0) {
    throw new Error(
      `no ${FIRST_VISIT_CHUNK}* in ${SITE_DIR}: if the first-visit page's file was renamed, set FIRST_VISIT_CHUNK in const.ts to its new name; if the page is no longer a lazy chunk, make it one again`,
    );
  }

  const { count, size, warnings } = await generateSW(SW_OPTIONS);
  for (const warning of warnings) {
    console.error(`build-sw: ${warning}`);
  }
  if (warnings.length > 0) {
    process.exit(1);
  }

  const worker = readFileSync(SW_OPTIONS.swDest, 'utf8');
  // without the shell in the precache no navigation works offline
  if (!worker.includes(`url:"${SHELL}"`)) {
    throw new Error(`${SW_OPTIONS.swDest} does not precache ${SHELL}`);
  }
  const wrong = NEVER_PRECACHED.filter((name) => worker.includes(name));
  if (wrong.length > 0) {
    throw new Error(
      `${SW_OPTIONS.swDest} precaches ${wrong.join(' and ')}; see const.ts for why not`,
    );
  }
  console.log(
    `build-sw: ${SW_OPTIONS.swDest} precaches ${count} files, ${(size / 1024).toFixed(1)} KiB`,
  );
} catch (error) {
  console.error('build-sw: failed', error);
  process.exit(1);
}

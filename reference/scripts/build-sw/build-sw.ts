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
import { readFileSync } from 'node:fs';
import { generateSW } from 'workbox-build';
import { NEVER_PRECACHED, SHELL, SW_OPTIONS } from './const.ts';

try {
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

import type { GenerateSWOptions } from 'workbox-build';
import { languagesIn } from '../../src/i18n/available.ts';
import { LANGUAGES } from '../../src/i18n/languages.ts';
import { unusedLocaleGlobs } from './locale-chunks.ts';

/** The static site the TanStack Start SPA build writes. Only this folder is deployed. */
export const SITE_DIR = 'dist/client';

/** The page every navigation gets: the prerendered shell. */
export const SHELL = 'index.html';

/**
 * How the file of the first-visit page begins. Vite names a lazy chunk after its source file,
 * src/ui/landing/landing.tsx, so this follows a rename of that file. The build stops when no
 * file starts like this (build-sw.ts).
 */
export const FIRST_VISIT_CHUNK = 'assets/landing-';

/**
 * The service worker: it precaches the whole site, lazy chunks and fonts included, so the app
 * works offline after the first visit. src/pwa.ts registers it and offers each new deploy in
 * the update sheet.
 *
 * releases.json stays out of it on purpose (`json` is not in the patterns): the running app is
 * the old version, so the next one's notes must come from the network. Precached, the update
 * sheet would show the old notes for ever.
 */
export const SW_OPTIONS: GenerateSWOptions = {
  globDirectory: SITE_DIR,
  globPatterns: ['**/*.{html,js,css,woff2,png,svg,webmanifest}'],
  globIgnores: [
    // the worker itself and Workbox's own runtime are not part of the app
    'sw.js',
    'workbox-*.js',
    // the first-visit page: whoever is past it never needs it, and without a network the app
    // opens in its place (src/ui/first-visit.tsx)
    `${FIRST_VISIT_CHUNK}*`,
    // nor the languages this build doesn't offer, which would cost every user their download
    ...unusedLocaleGlobs(
      languagesIn(LANGUAGES, { dev: false, drafts: process.env.VITE_DRAFT_LANGUAGES === '1' }),
    ),
  ],
  swDest: `${SITE_DIR}/sw.js`,
  // every navigation, offline too, opens the SPA shell
  navigateFallback: `/${SHELL}`,
  // the Vite asset names hold a content hash, so they need no revision of their own
  dontCacheBustURLsMatching: /^assets\//,
  sourcemap: false,
  // skipWaiting stays off: a new worker waits until the user presses Update now, so the page
  // never reloads under them. Workbox then writes a listener for the SKIP_WAITING message,
  // which src/pwa.ts posts. clientsClaim: the first visit's page comes under the worker too, so
  // updating on that page reloads into the next version.
  clientsClaim: true,
};

/** What the written worker must not name: checked after each build, so a wider glob can't slip in. */
export const NEVER_PRECACHED: readonly string[] = ['releases.json', FIRST_VISIT_CHUNK];

import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { localeChunkName } from './scripts/build-sw/locale-chunks.ts';

const { version } = JSON.parse(
  readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf8'),
);

export default defineConfig({
  plugins: [
    tailwindcss(),
    // SPA mode: the build renders the app shell once into dist/client/index.html,
    // so dist/client is a static site that needs no Node server at runtime.
    // scripts/build-sw/build-sw.ts then writes the service worker over it.
    tanstackStart({ spa: { enabled: true, prerender: { outputPath: '/index.html' } } }),
    viteReact(),
  ],
  define: {
    // the version the Info screen shows, and the one an update is compared with
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(version),
  },
  // reads `paths` from tsconfig.json, so the `@/` alias is written once
  resolve: { tsconfigPaths: true },
  // The first bundle is about 777 kB (263 kB gzipped): React, the UI SDK, the router, i18next
  // with the English texts, and the drawer under the update sheet. The first screen or the offer
  // of an update needs each of them. The limit sits just above that size, so that the warning
  // still means something: a dependency got in. Find it before you raise the limit, and after an
  // upgrade that moves the size, set the limit just above the new one.
  build: {
    chunkSizeWarningLimit: 800,
    // translation chunks carry their language in the name, so the service worker build can
    // leave out the ones this build doesn't offer
    rolldownOptions: { output: { chunkFileNames: localeChunkName } },
  },
});

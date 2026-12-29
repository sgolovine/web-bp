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
  // React, the router and the UI SDK make one chunk of about 620 kB (210 kB gzipped). The limit
  // sits just above it, so that the warning still means something: a dependency got in.
  build: {
    chunkSizeWarningLimit: 700,
    // translation chunks carry their language in the name, so the service worker build can
    // leave out the ones this build doesn't offer
    rolldownOptions: { output: { chunkFileNames: localeChunkName } },
  },
});

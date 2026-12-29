import { defineConfig } from 'vitest/config';

// Unit tests only: no tanstackStart() plugin (it is for the dev server and the build).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    // tests run in Node, with every text in English
    setupFiles: ['src/i18n/__tests__/util/setup.ts'],
  },
});

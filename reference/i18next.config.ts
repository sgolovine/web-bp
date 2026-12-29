import { defineConfig } from 'i18next-cli';

/**
 * Checks for the texts in code: that every key used is in the English file, and that no text
 * is written straight into a component (`pnpm i18n:check`). `scripts/i18n/` looks after the
 * other languages. See src/i18n/README.md.
 */

/** Props of our own components that hold text, beside those every linter knows (`title`, `label`…). */
const TEXT_PROPS = [
  'actLabel',
  'closeLabel',
  'description',
  'keepLabel',
  'note',
  'rulesTitle',
  'status',
];

/** The dev tools, in English for good: only the owner reads them. */
const ENGLISH_ONLY = [
  'src/routes/_app/menu_.dev.tsx',
  'src/ui/dev-layers.tsx',
  'src/ui/dev-tools.tsx',
];

export default defineConfig({
  // only English: the tool gives other languages English's plural forms, not their own
  locales: ['en'],
  extract: {
    input: ['src/**/*.{ts,tsx}'],
    ignore: ['src/**/__tests__/**', 'src/routeTree.gen.ts'],
    output: 'src/i18n/locales/{{language}}/{{namespace}}.json',
    defaultNS: 'ui',
    // keys in tables (`t(LABELS[id])`) look unused to it
    removeUnusedKeys: false,
    sort: false,
  },
  lint: {
    acceptedTags: 'all',
    acceptedAttributes: { '*': TEXT_PROPS },
    checkConcatenation: 'error',
    ignore: ENGLISH_ONLY,
  },
});

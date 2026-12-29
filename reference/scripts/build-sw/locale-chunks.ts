import { ENGLISH, LANGUAGES } from '../../src/i18n/languages.ts';

/** The path of a translation file: its language and namespace. */
const LOCALE_FILE = /\/src\/i18n\/locales\/([^/]+)\/([^/]+)\.json$/;

/**
 * The file name pattern of a chunk, for Vite: `assets/locale-pt-BR.ui-[hash].js` for a
 * translation file, and Vite's own default for the rest. Without it every language's chunk is
 * called `ui-[hash].js`, and the service worker build can't tell which to leave out. The dot,
 * which no language code has, keeps the files of `pt` and `pt-BR` apart: a glob for `pt` would
 * otherwise match both.
 */
export function localeChunkName({ facadeModuleId }: { facadeModuleId?: string | null }): string {
  const [, language, namespace] = LOCALE_FILE.exec(facadeModuleId ?? '') ?? [];
  return language ? `assets/locale-${language}.${namespace}-[hash].js` : 'assets/[name]-[hash].js';
}

/**
 * Globs for the translation chunks no user of this build loads: those of languages it doesn't
 * offer, and English, which is in the main bundle and so needs no chunk.
 */
export const unusedLocaleGlobs = (
  offered: readonly { code: string }[],
  languages: readonly { code: string }[] = LANGUAGES,
): string[] =>
  languages
    .filter(({ code }) => code === ENGLISH || !offered.some((language) => language.code === code))
    .map(({ code }) => `assets/locale-${code}.*.js`);

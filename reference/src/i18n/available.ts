import { LANGUAGES, type Language, type LanguageChoice } from './languages';

/** Those of `languages` a build has: the `ready` ones, and the drafts in dev builds or with `VITE_DRAFT_LANGUAGES=1`. */
export const languagesIn = <Listed extends Pick<Language, 'status'>>(
  languages: readonly Listed[],
  { dev, drafts }: { dev: boolean; drafts: boolean },
) => languages.filter(({ status }) => status === 'ready' || dev || drafts);

/** The languages a user of this build can pick. With one alone, the Menu has no Language row. */
export const AVAILABLE_LANGUAGES = languagesIn(LANGUAGES, {
  // `env` is missing where Vite isn't: the scripts that run the stores in Node
  dev: import.meta.env?.DEV ?? false,
  drafts: import.meta.env?.VITE_DRAFT_LANGUAGES === '1',
});

/** Whether `value` is a choice this build has. */
export const isLanguageChoice = (value: unknown): value is LanguageChoice =>
  value === 'system' || AVAILABLE_LANGUAGES.some(({ code }) => code === value);

/** `code` without its region: `pt` for `pt-BR`, `zh-Hans` for `zh-Hans-CN` and `zh-Hant` for `zh-TW`. */
function withoutRegion(code: string): string {
  const { language, script } = new Intl.Locale(code).maximize();
  return `${language}-${script}`;
}

/**
 * The language to show for the browser's `code`: that one, or the one we have for another
 * region (`pt-BR` for `pt-PT`, `en` for `en-AU`). Any other code comes back as it is.
 *
 * A language listed without a region or script stands for all of its codes, so list one with
 * two scripts by its script (`zh-Hans`). That also keeps the browser's language data, slow to
 * load, out of a start in English.
 *
 * Without this, i18next takes an exact match later in the browser's list over a near one
 * earlier: English for `pt-PT, en`.
 */
export function closestLanguage(
  code: string,
  available: readonly { code: string }[] = AVAILABLE_LANGUAGES,
): string {
  const exact = available.find((language) => language.code === code);
  if (exact) {
    return exact.code;
  }
  const [primary] = code.split('-');
  const sameLanguage = available.filter((language) => language.code.split('-')[0] === primary);
  const whole = sameLanguage.find((language) => language.code === primary);
  if (whole) {
    return whole.code;
  }
  if (sameLanguage.length === 0) {
    return code;
  }
  try {
    const wanted = withoutRegion(code);
    return sameLanguage.find((language) => withoutRegion(language.code) === wanted)?.code ?? code;
  } catch {
    // not a language code
    return code;
  }
}

/** A language's own name. */
export const languageName = (code: string): string =>
  LANGUAGES.find((language) => language.code === code)?.name ?? code;

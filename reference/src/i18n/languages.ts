/**
 * The languages, in the order the Language screen lists them. Plain data: the scripts read it
 * too. To add one, see README.md.
 */
export const LANGUAGES = [
  { code: 'en', name: 'English', status: 'ready' },
  // a draft until a fluent reader has checked it: in the build, but not offered to users
  { code: 'pt-BR', name: 'Português (Brasil)', status: 'draft' },
] as const satisfies readonly Language[];

export interface Language {
  /** A BCP 47 code, and the name of its folder in `locales/`. */
  code: string;
  /** Its name in the language itself, so its readers can find it. */
  name: string;
  /** `ready` is for users; `draft` is still being translated: dev builds only. */
  status: 'ready' | 'draft';
}

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

/** What the user picked: a language, or whatever the browser asks for. */
export type LanguageChoice = 'system' | LanguageCode;

/** The language the app is written in, and what a missing translation shows. */
export const ENGLISH = 'en' satisfies LanguageCode;

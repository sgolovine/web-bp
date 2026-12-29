import { neededForms, pluralKey, possibleForms } from './plural-forms.ts';
import type { Locale } from './types.ts';

const textOf = (value: string | Locale | undefined) => (typeof value === 'string' ? value : '');

/** The entries a language has for one English entry: the same key, or every plural form it needs. */
function entriesFor(
  key: string,
  english: Locale,
  translated: Locale,
  language: string,
): [string, string][] {
  const plural = pluralKey(key);
  const isPlural = plural && `${plural.base}${plural.ordinal ? '_ordinal' : ''}_other` in english;
  // `_zero` is a sentence of its own in English, whatever the language's rules
  if (!isPlural || (plural.form === 'zero' && !plural.ordinal)) {
    return [[key, textOf(translated[key])]];
  }
  // the `other` form, which every plural has, stands for them all
  if (plural.form !== 'other') {
    return [];
  }
  const stem = key.slice(0, -'other'.length);
  const needed = neededForms(language, plural.ordinal);
  return possibleForms(language, plural.ordinal).flatMap((form): [string, string][] => {
    const text = textOf(translated[stem + form]);
    return text || needed.includes(form) ? [[stem + form, text]] : [];
  });
}

/**
 * `translated` with the keys of `english`, in its order: a key it lacks is empty, one English
 * lacks is left out, and a plural has the forms `language` needs, plus any optional ones
 * already translated.
 */
export function syncLocale(english: Locale, translated: Locale, language: string): Locale {
  return Object.fromEntries(
    Object.entries(english).flatMap(([key, value]): [string, string | Locale][] => {
      if (typeof value === 'string') {
        return entriesFor(key, english, translated, language);
      }
      const nested = translated[key];
      return [[key, syncLocale(value, typeof nested === 'object' ? nested : {}, language)]];
    }),
  );
}

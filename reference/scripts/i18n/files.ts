import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ENGLISH, LANGUAGES } from '../../src/i18n/languages.ts';
import type { Locale } from './types.ts';

const LOCALES_DIR = 'src/i18n/locales';

/** The languages with files of their own to translate. */
export const TRANSLATED = LANGUAGES.filter(({ code }) => code !== ENGLISH);

/** The namespaces, one for each English file. */
export const namespaces = (): string[] =>
  readdirSync(join(LOCALES_DIR, ENGLISH)).map((file) => file.replace(/\.json$/, ''));

const pathOf = (language: string, namespace: string) =>
  join(LOCALES_DIR, language, `${namespace}.json`);

/** A language's file; empty if it has none yet. */
export function readLocale(language: string, namespace: string): Locale {
  const path = pathOf(language, namespace);
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
}

export const writeLocale = (language: string, namespace: string, locale: Locale) =>
  writeFileSync(pathOf(language, namespace), `${JSON.stringify(locale, null, 2)}\n`);

/** Every text of a file by its whole key: `menu.confirm.deleteItem.label`. */
export const flatten = (locale: Locale, prefix = ''): [key: string, text: string][] =>
  Object.entries(locale).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );

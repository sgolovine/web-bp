/**
 * Gives every language the keys of the English file, in its order:
 *
 *   pnpm i18n:sync
 *
 * A new key is empty, which shows the English until it is translated. A key English no longer
 * has is removed, and printed if it was translated. `i18next-cli sync` does nearly this, but it
 * gives each language the plural forms of English instead of its own.
 */
import { mkdirSync } from 'node:fs';
import { ENGLISH } from '../../src/i18n/languages.ts';
import { flatten, namespaces, readLocale, TRANSLATED, writeLocale } from './files.ts';
import { syncLocale } from './sync-locale.ts';

for (const { code } of TRANSLATED) {
  mkdirSync(`src/i18n/locales/${code}`, { recursive: true });
  for (const namespace of namespaces()) {
    const before = readLocale(code, namespace);
    const after = syncLocale(readLocale(ENGLISH, namespace), before, code);
    writeLocale(code, namespace, after);
    const kept = new Map(flatten(after));
    const removed = flatten(before).filter(([key, text]) => text && !kept.has(key));
    for (const [key, text] of removed) {
      console.log(`${code}/${namespace} removed ${key}: ${text}`);
    }
    const empty = [...kept.values()].filter((text) => !text).length;
    console.log(`${code}/${namespace}: ${kept.size} texts, ${empty} to translate`);
  }
}

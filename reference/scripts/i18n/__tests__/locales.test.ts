import { afterAll, describe, expect, it } from 'vitest';
import { ENGLISH } from '../../../src/i18n/languages.ts';
import { flatten, namespaces, readLocale, TRANSLATED } from '../files.ts';
import { pluralKey } from '../plural-forms.ts';
import { slotNames, tags } from '../slots.ts';
import { syncLocale } from '../sync-locale.ts';

/** The groups of `ui.json`, one per area; src/i18n/README.md lists them. */
const GROUPS = 'common nav home items menu confirm update install landing error'.split(' ');

const english = Object.fromEntries(namespaces().map((name) => [name, readLocale(ENGLISH, name)]));

/** The English texts a translation of `key` can be of: every form of a plural, else the one text. */
function sources(namespace: string, key: string): string[] {
  const texts = new Map(flatten(english[namespace]));
  const text = texts.get(key);
  const plural = pluralKey(key);
  if (!plural) {
    return text === undefined ? [] : [text];
  }
  const stem = `${plural.base}${plural.ordinal ? '_ordinal' : ''}_`;
  const forms = [...texts].filter(([other]) => other.startsWith(stem) && pluralKey(other));
  return forms.map(([, form]) => form);
}

describe('English', () => {
  it('has the fixed groups, in order', () => {
    expect(Object.keys(english.ui)).toEqual(GROUPS);
  });

  it.each(namespaces())('%s.json has a text for every key', (namespace) => {
    const texts = flatten(english[namespace]);
    // `i18next-cli extract` writes the key as the text of one it finds missing
    expect(texts.filter(([key, text]) => !text.trim() || text === key)).toEqual([]);
  });

  it.each(namespaces())('%s.json has an `_other` for every plural', (namespace) => {
    const keys = new Set(flatten(english[namespace]).map(([key]) => key));
    const lonely = [...keys].filter((key) => {
      const plural = pluralKey(key);
      return plural && !keys.has(`${plural.base}${plural.ordinal ? '_ordinal' : ''}_other`);
    });
    expect(lonely).toEqual([]);
  });
});

describe.each(TRANSLATED)('$code', ({ code, status }) => {
  describe.each(namespaces())('%s.json', (namespace) => {
    const locale = readLocale(code, namespace);
    const translated = flatten(locale).filter(([, text]) => text);

    it('has the keys of English, in its order: run `pnpm i18n:sync`', () => {
      expect(JSON.stringify(locale, null, 2)).toBe(
        JSON.stringify(syncLocale(english[namespace], locale, code), null, 2),
      );
    });

    it('fills the slots of English, and no others', () => {
      const wrong = translated.filter(([key, text]) => {
        const all = new Set(sources(namespace, key).flatMap(slotNames));
        const own = slotNames(text);
        // a form for one number can leave the count out: "an item"
        const missing = [...all].filter((name) => name !== 'count' && !own.includes(name));
        return missing.length > 0 || own.some((name) => !all.has(name));
      });
      expect(wrong).toEqual([]);
    });

    it('has the tags of English', () => {
      const wrong = translated.filter(
        ([key, text]) =>
          !sources(namespace, key).some((source) => `${tags(source)}` === `${tags(text)}`),
      );
      expect(wrong).toEqual([]);
    });

    const missing = flatten(locale).filter(([, text]) => !text);

    it.runIf(status === 'ready')('is fully translated', () => {
      expect(missing).toEqual([]);
    });

    // a draft may lack some: they show in English
    if (status !== 'ready' && missing.length > 0) {
      afterAll(() =>
        console.warn(`${code}/${namespace}.json: ${missing.length} texts to translate`),
      );
    }
  });
});

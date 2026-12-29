/** A key's plural ending: `_one`, `_ordinal_few` and so on. */
const PLURAL_ENDING = /^(.+?)(_ordinal)?_(zero|one|two|few|many|other)$/;

/** The numbers whose plural a language must have; `many` in Portuguese starts at 1,000,000 and falls back to `other`. */
const EVERYDAY_NUMBERS = Array.from({ length: 1001 }, (_, count) => count);

export interface PluralKey {
  /** The key without its plural ending. */
  base: string;
  ordinal: boolean;
  form: Intl.LDMLPluralRule;
}

/** The parts of a plural key, or `undefined` for a key that isn't one. */
export function pluralKey(key: string): PluralKey | undefined {
  const [, base, ordinal, form] = PLURAL_ENDING.exec(key) ?? [];
  return base ? { base, ordinal: Boolean(ordinal), form: form as Intl.LDMLPluralRule } : undefined;
}

/** The plural forms a translation into `language` can't do without, `other` among them. */
export function neededForms(language: string, ordinal: boolean): Intl.LDMLPluralRule[] {
  const rules = new Intl.PluralRules(language, { type: ordinal ? 'ordinal' : 'cardinal' });
  const used = new Set(EVERYDAY_NUMBERS.map((count) => rules.select(count)));
  return rules
    .resolvedOptions()
    .pluralCategories.filter((form) => form === 'other' || used.has(form));
}

/** Every plural form `language` has a rule for. */
export const possibleForms = (language: string, ordinal: boolean): Intl.LDMLPluralRule[] =>
  new Intl.PluralRules(language, { type: ordinal ? 'ordinal' : 'cardinal' }).resolvedOptions()
    .pluralCategories;

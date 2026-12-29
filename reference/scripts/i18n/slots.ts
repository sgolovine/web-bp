/** The slots of a text, `{{count}}` and `{{name}}`, in alphabetical order. */
const slots = (text: string): string[] =>
  [...text.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)].map(([, slot]) => slot).toSorted();

/** The names in the slots of a text, once each: `count` for `{{count, number}}`. */
export const slotNames = (text: string): string[] => [
  ...new Set(slots(text).map((slot) => slot.split(',')[0].trim())),
];

/** The tags of a text, `<strong>` and `</strong>`, in alphabetical order. */
export const tags = (text: string): string[] =>
  [...text.matchAll(/<\/?[^>]+>/g)].map(([tag]) => tag).toSorted();

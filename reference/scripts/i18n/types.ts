/** A translation file: texts, in groups. */
export interface Locale {
  readonly [key: string]: string | Locale;
}

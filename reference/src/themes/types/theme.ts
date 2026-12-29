import type { TOKENS } from '../const/tokens';

export type Token = (typeof TOKENS)[number];

/** A value for every token, each an `oklch(...)` color. */
export type TokenMap = Record<Token, string>;

/** A color theme: its colors in light mode and in dark mode. */
export interface Theme {
  /** Kebab-case, the value of `data-theme` on `<html>`. */
  id: string;
  /** The name in the theme picker. A proper name, the same in every language. */
  label: string;
  light: TokenMap;
  dark: TokenMap;
}

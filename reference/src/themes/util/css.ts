import { TOKENS } from '../const/tokens';
import type { Theme, Token } from '../types/theme';

/**
 * The CSS block of one theme: every token as `light-dark(<light>, <dark>)`, so the inherited
 * `color-scheme` picks the mode. The default theme also applies on `:root`, before any
 * `data-theme` is set.
 */
export function themeCss(theme: Theme, isDefault: boolean): string {
  return block(
    theme,
    isDefault,
    (token) => `light-dark(${theme.light[token]}, ${theme.dark[token]})`,
  );
}

/** The light colors of one theme only, for a browser without `light-dark()`. */
export function lightThemeCss(theme: Theme, isDefault: boolean): string {
  return block(theme, isDefault, (token) => theme.light[token]);
}

function block(theme: Theme, isDefault: boolean, value: (token: Token) => string): string {
  const selector = `${isDefault ? ':root, ' : ''}[data-theme="${theme.id}"]`;
  const declarations = TOKENS.map((token) => `  --${token}: ${value(token)};`);
  return `${selector} {\n${declarations.join('\n')}\n}`;
}

/**
 * The CSS of every theme. The default theme's block comes first: `:root` and `[data-theme]`
 * have the same specificity, so a later `[data-theme]` block wins on `<html>` over the `:root`
 * defaults. A browser without `light-dark()` (Safari before 17.5) would drop every color, so it
 * gets the light colors instead.
 */
export function themesCss(themes: readonly Theme[], defaultId: string): string {
  const ordered = [
    ...themes.filter((theme) => theme.id === defaultId),
    ...themes.filter((theme) => theme.id !== defaultId),
  ];
  const both = ordered.map((theme) => themeCss(theme, theme.id === defaultId));
  const light = ordered.map((theme) => lightThemeCss(theme, theme.id === defaultId));
  return `${both.join('\n')}\n@supports not (color: light-dark(white, black)) {\n${light.join('\n')}\n}`;
}

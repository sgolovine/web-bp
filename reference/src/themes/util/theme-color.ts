import { formatColor, parseColor, toGamut } from '@ui-sdk/core/color';
import type { Theme } from '../types/theme';

/** The background of `theme` in `mode` as a hex color, for the `theme-color` meta tag. */
export function themeColorHex(theme: Theme, mode: 'light' | 'dark'): string {
  const background = parseColor(theme[mode].background);
  if (background === null) {
    throw new Error(`The background of the ${theme.id} theme is not a color.`);
  }
  return formatColor(toGamut(background, 'srgb'), 'hex');
}

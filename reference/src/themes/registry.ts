import { neutral } from './neutral';
import { ocean } from './ocean';
import type { Theme } from './types/theme';

// To add a theme: copy a theme file (like ocean.ts), change its id, label and colors, and add it
// to THEMES below. The picker shows the themes in this order; the tests check every theme's
// tokens and contrast.
export const THEMES: readonly Theme[] = [neutral, ocean];

/** The theme a new user sees. public/manifest.webmanifest carries its light background. */
export const DEFAULT_THEME_ID = 'neutral';

export const THEME_IDS: readonly string[] = THEMES.map((theme) => theme.id);

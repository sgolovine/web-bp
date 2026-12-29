import {
  createColorScheme,
  createLocalStorage,
  createPreference,
  type PreferenceLike,
} from '@ui-sdk/core';
import { DEFAULT_THEME_ID, THEME_IDS } from '../themes/registry';
import { COLOR_SCHEME_KEY, THEME_KEY } from './const/storage-keys';

/**
 * The user's appearance: the mode and the color theme, each in its own localStorage key.
 * `<Preferences>` in the root route puts them on `<html>` as `data-color-scheme` and
 * `data-theme` with an inline script, before the first paint, and src/css/index.css and the
 * theme CSS style by them. A key is written only when the user picks, never at launch.
 */

/** Light, Dark or System (the default), on `<html data-color-scheme>`. */
export const colorScheme = createColorScheme({
  global: true,
  storage: createLocalStorage(COLOR_SCHEME_KEY),
});

/** The id of a theme in `THEMES`, on `<html data-theme>`. */
export const theme = createPreference({
  values: THEME_IDS,
  defaultValue: DEFAULT_THEME_ID,
  attribute: 'data-theme',
  global: true,
  storage: createLocalStorage(THEME_KEY),
});

export const APPEARANCE_PREFERENCES: readonly PreferenceLike[] = [colorScheme, theme];

import { usePreference } from '@ui-sdk/react/preferences';
import { useEffect } from 'react';
import { colorScheme, theme } from '../store/appearance';
import { DEFAULT_THEME_ID, THEMES } from '../themes/registry';
import { themeColorHex } from '../themes/util/theme-color';

/**
 * Sets the `theme-color` meta tags (the color of the browser's bars and of the status bar) to
 * the background of the chosen theme and mode. The root route renders one tag for a light
 * device and one for a dark device, so with System each tag gets its own mode, and with Light
 * or Dark both get the chosen one.
 */
export function ThemeColorMeta() {
  const { value: mode } = usePreference(colorScheme);
  const { value: themeId } = usePreference(theme);

  useEffect(() => {
    const active =
      THEMES.find((each) => each.id === themeId) ??
      THEMES.find((each) => each.id === DEFAULT_THEME_ID);
    if (active === undefined) {
      return;
    }
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      const metaMode = meta.media.includes('dark') ? 'dark' : 'light';
      meta.setAttribute('content', themeColorHex(active, mode === 'system' ? metaMode : mode));
    }
  }, [mode, themeId]);

  return null;
}

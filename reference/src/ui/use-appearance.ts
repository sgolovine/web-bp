import { usePreference } from '@ui-sdk/react/preferences';
import { useTranslation } from 'react-i18next';
import { colorScheme, theme } from '../store/appearance';
import { THEMES } from '../themes/registry';
import { MODE_WORDS } from './const/appearance';

/** The appearance in a few words, such as "System · Neutral", for the rows that link to it. */
export function useAppearanceWords(): string {
  const { t } = useTranslation();
  const { value: mode } = usePreference(colorScheme);
  const { value: themeId } = usePreference(theme);
  const label = THEMES.find((each) => each.id === themeId)?.label ?? themeId;
  return t('menu.appearance.words', { mode: t(MODE_WORDS[mode]), theme: label });
}

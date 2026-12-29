import type { TFunction } from 'i18next';
import { languageName } from '../../i18n/available';
import { CONFIRM_IDS } from '../../store/const/settings';
import type { Settings } from '../../store/types/settings';

/** The Confirmations row's live words: whether every action asks first, or how many do. */
export function confirmStatus(t: TFunction, settings: Settings): string {
  const on = CONFIRM_IDS.filter((id) => settings.confirm[id]).length;
  if (on === CONFIRM_IDS.length) {
    return t('menu.confirmations.allOn');
  }
  if (on === 0) {
    return t('menu.confirmations.allOff');
  }
  return t('menu.confirmations.someOn', { on, of: CONFIRM_IDS.length });
}

/** The Language row's live words: the language on screen, under its own name, and whether it follows the system. */
export function languageStatus(t: TFunction, settings: Settings, shown: string): string {
  const name = languageName(shown);
  return settings.language === 'system' ? t('menu.language.following', { language: name }) : name;
}

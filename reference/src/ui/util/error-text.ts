import i18next from 'i18next';
import ui from '../../i18n/locales/en/ui.json';
import { ERROR_WORDS } from '../const/error';

/**
 * A text of the error screen: in the user's language once i18next has started. The screen can
 * also show before that, or because that failed. Then the text comes straight from the English
 * file, which is in the first bundle. Not `useTranslation`: before the start it has no text to
 * give, and this screen must not need anything that may be what broke.
 */
export const errorText = (word: keyof typeof ERROR_WORDS): string =>
  i18next.isInitialized ? i18next.t(ERROR_WORDS[word]) : ui.error[word];

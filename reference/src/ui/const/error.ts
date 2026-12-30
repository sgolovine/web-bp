import type { ParseKeys } from 'i18next';
import type ui from '../../i18n/locales/en/ui.json';

/** The texts of the error screen, as whole keys: one for each text of the English `error` group. */
export const ERROR_WORDS = {
  title: 'error.title',
  note: 'error.note',
  reload: 'error.reload',
} as const satisfies Record<keyof typeof ui.error, ParseKeys>;

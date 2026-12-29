import type { ConfirmId, Settings } from '../types/settings';

/** Every confirmation that can be turned off, in the order the Confirmations screen lists them. */
export const CONFIRM_IDS: readonly ConfirmId[] = [
  'deleteItem',
  'deleteDone',
  'discardDraft',
  'devTools',
];

/** A new user's settings: the browser's language, every action asks first, and no dev tools. */
export const DEFAULT_SETTINGS: Settings = {
  v: 1,
  language: 'system',
  confirm: { deleteItem: true, deleteDone: true, discardDraft: true, devTools: true },
  devTools: false,
};

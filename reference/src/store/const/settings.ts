import type { Settings } from '../types/settings';

/**
 * Every confirmation that can be turned off, in the order the Confirmations screen lists them.
 * A new one is added here and nowhere else by hand: the type `ConfirmId` is made from this list,
 * so the type checker then asks for its default below and for its words
 * (src/ui/const/confirm.ts). Were the type written out beside the list, an id left out of the
 * list would get no switch and ask first for good, with nothing red.
 */
export const CONFIRM_IDS = ['deleteItem', 'deleteDone', 'discardDraft', 'devTools'] as const;

/** A new user's settings: the browser's language, every action asks first, and no dev tools. */
export const DEFAULT_SETTINGS: Settings = {
  v: 1,
  language: 'system',
  confirm: { deleteItem: true, deleteDone: true, discardDraft: true, devTools: true },
  devTools: false,
};

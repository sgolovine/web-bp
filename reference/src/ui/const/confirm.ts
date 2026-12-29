import type { ParseKeys } from 'i18next';
import type { ConfirmId } from '../../store/types/settings';

/** The keys of each confirmation's switch on the Confirmations screen: its name and what it covers. */
export const CONFIRM_WORDS = {
  deleteItem: { label: 'confirm.deleteItem.label', note: 'confirm.deleteItem.note' },
  deleteDone: { label: 'confirm.deleteDone.label', note: 'confirm.deleteDone.note' },
  discardDraft: { label: 'confirm.discardDraft.label', note: 'confirm.discardDraft.note' },
  devTools: { label: 'confirm.devTools.label', note: 'confirm.devTools.note' },
} as const satisfies Record<ConfirmId, { label: ParseKeys; note: ParseKeys }>;

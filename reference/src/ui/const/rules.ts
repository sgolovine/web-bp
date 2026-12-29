import type { ParseKeys } from 'i18next';

/**
 * The lines behind each screen's info button, as keys: one short line per rule. The screen
 * translates them (`RULES.map((rule) => t(rule))`); a table holds keys, never text.
 */
export const ITEM_RULES = [
  'items.rules.saved',
  'items.rules.done',
  'items.rules.delete',
] as const satisfies readonly ParseKeys[];

export const APPEARANCE_RULES = [
  'menu.appearance.rules.mode',
  'menu.appearance.rules.theme',
  'menu.appearance.rules.saved',
] as const satisfies readonly ParseKeys[];

export const CONFIRM_RULES = [
  'menu.confirmations.rules.asks',
  'menu.confirmations.rules.off',
] as const satisfies readonly ParseKeys[];

export const LANGUAGE_RULES = [
  'menu.language.rules.system',
  'menu.language.rules.saved',
] as const satisfies readonly ParseKeys[];

export const INFO_RULES = [
  'menu.info.rules.download',
  'menu.info.rules.closed',
  'menu.info.rules.devTools',
] as const satisfies readonly ParseKeys[];

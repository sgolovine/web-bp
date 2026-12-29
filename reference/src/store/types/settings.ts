import type { LanguageChoice } from '../../i18n/languages';

/** An action that asks before it happens, unless the user turns its confirmation off. */
export type ConfirmId = 'deleteItem' | 'deleteDone' | 'discardDraft' | 'devTools';

/** The user's settings, persisted in localStorage (`settings.ts`). */
export interface Settings {
  v: 1;
  /** The language picked, or `system` to follow the browser. */
  language: LanguageChoice;
  /** Whether each action asks first. */
  confirm: Readonly<Record<ConfirmId, boolean>>;
  /** Whether the dev tools are on. Off until the user turns them on, in every build. */
  devTools: boolean;
}

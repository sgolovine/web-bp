import type { LanguageChoice } from '../../i18n/languages';
import type { CONFIRM_IDS } from '../const/settings';

/**
 * An action that asks before it happens, unless the user turns its confirmation off. One of
 * `CONFIRM_IDS`: add a new one to that list.
 */
export type ConfirmId = (typeof CONFIRM_IDS)[number];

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

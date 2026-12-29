import type { LanguageChoice } from '../../i18n/languages';
import type { Item, ItemDraft } from '../../store/types/items';
import type { ConfirmId, Settings } from '../../store/types/settings';

/**
 * The state the app shell owns and shares with every section route: the saves and the actions
 * that change them. It lives in the layout route, so it survives moving between sections.
 */
export interface AppState {
  /** The user's settings; an action reads its own with `useAsksFirst`. */
  settings: Settings;
  /** Every saved item, newest first. */
  items: readonly Item[];
  setConfirm(id: ConfirmId, on: boolean): void;
  setDevTools(on: boolean): void;
  /** The language picked on the Language screen, and the one still loading, if any. */
  language: { pending: LanguageChoice | undefined; switchTo(choice: LanguageChoice): void };
  addItem(draft: ItemDraft): void;
  setDone(id: string, done: boolean): void;
  removeItem(id: string): void;
  /** Delete every done item. */
  removeDone(): void;
  /** Dev tools only: replace the whole list. */
  replaceItems(items: readonly Item[]): void;
}

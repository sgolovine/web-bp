import { INSTALL_HINT_KEY } from './const/storage-keys';

/** Whether the user closed the install hint. A storage error counts as not closed. */
export function isInstallHintClosed(): boolean {
  try {
    return localStorage.getItem(INSTALL_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

/** Remembers that the hint was closed. */
export function closeInstallHint(): void {
  try {
    localStorage.setItem(INSTALL_HINT_KEY, '1');
  } catch {
    // the hint shows again on the next launch
  }
}

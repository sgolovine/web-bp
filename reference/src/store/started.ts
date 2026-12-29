import { KEY_PREFIX, STARTED_KEY } from './const/storage-keys';

/**
 * Whether this browser has used the app before: it holds anything of the app's, so a user from
 * before `STARTED_KEY` existed counts too. `false` when storage is blocked.
 */
export function hasStarted(): boolean {
  try {
    return Object.keys(localStorage).some((key) => key.startsWith(KEY_PREFIX));
  } catch {
    return false;
  }
}

/** Notes that the user started the app, so the first-visit page never comes back. */
export function markStarted(now: Date = new Date()): void {
  try {
    localStorage.setItem(STARTED_KEY, now.toISOString());
  } catch {
    // storage is full or blocked: the app still starts, and the page is back at the next visit
  }
}

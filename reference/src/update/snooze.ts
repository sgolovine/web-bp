import { UPDATE_SNOOZE_KEY } from '../store/const/storage-keys';
import type { Snooze, UpdateNews } from './types';

/** The user's last "Later", or `null` without one. */
export function loadSnooze(): Snooze | null {
  try {
    const saved = JSON.parse(localStorage.getItem(UPDATE_SNOOZE_KEY) ?? 'null');
    return typeof saved?.until === 'number' ? saved : null;
  } catch {
    return null;
  }
}

export function saveSnooze(snooze: Snooze): void {
  try {
    localStorage.setItem(UPDATE_SNOOZE_KEY, JSON.stringify(snooze));
  } catch {
    // storage is full or blocked: "Later" then lasts until the next launch
  }
}

/**
 * When an update may be offered, as epoch milliseconds; 0 for right away. "Later" only puts
 * off the version it was said to, so a newer one is offered at once: with several deploys in a
 * day, a "Later" that hid them all would hide every one after the first. When the version
 * isn't known, it counts as the same.
 */
export function offerFrom(snooze: Snooze | null, news: UpdateNews | null): number {
  if (!snooze || (news && news.version !== snooze.version)) {
    return 0;
  }
  return snooze.until;
}

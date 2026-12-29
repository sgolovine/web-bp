import { LAST_VERSION_KEY } from '../store/const/storage-keys';

/** The newest version the user has been told about; `null` on the first launch. */
export function loadLastVersion(): string | null {
  try {
    const version = localStorage.getItem(LAST_VERSION_KEY);
    return version && /^\d+\.\d+\.\d+$/.test(version) ? version : null;
  } catch {
    return null;
  }
}

export function saveLastVersion(version: string): void {
  try {
    localStorage.setItem(LAST_VERSION_KEY, version);
  } catch {
    // storage is full or blocked: then there is no last version to compare with either
  }
}

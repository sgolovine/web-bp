/** The part of `StorageManager` that the request uses. */
export interface PersistStorage {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
}

/** One request for each page session. */
const session = { requested: false };

/**
 * Asks the browser to keep the site's data (`navigator.storage.persist()`), so that the saves are
 * not evicted when the device runs low on space. Call it after the first action worth keeping,
 * not at launch: browsers grant it more readily to a site that was used. Never throws.
 */
export async function requestPersistentStorage(
  storage: PersistStorage | undefined = typeof navigator === 'undefined'
    ? undefined
    : navigator.storage,
): Promise<void> {
  if (session.requested) {
    return;
  }
  // biome-ignore lint/plugin/no-reassignment: the one flag of this module, set once for the page session
  session.requested = true;
  try {
    if (typeof storage?.persist !== 'function') {
      return;
    }
    if (typeof storage.persisted === 'function' && (await storage.persisted())) {
      return;
    }
    await storage.persist();
  } catch {
    // the browser refused or failed: the data stays "best effort"
  }
}

/** Allows a new request: for the tests, and for Start over on the dev tools page. */
export function resetPersistentStorageRequest(): void {
  // biome-ignore lint/plugin/no-reassignment: see above
  session.requested = false;
}

/** Marks the storage this file makes, so that a write can tell it from the browser's own. */
const IN_MEMORY = Symbol('in memory');

/** The part of `Storage` the app uses, kept in memory. */
function memoryStorage() {
  const entries = new Map<string, string>();
  return {
    [IN_MEMORY]: true,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, String(value)),
    removeItem: (key: string) => void entries.delete(key),
    clear: () => entries.clear(),
  };
}

/** Whether `storage` is the one in memory: what is saved there is gone when the page closes. */
export function isInMemory(storage: object): boolean {
  return IN_MEMORY in storage;
}

/**
 * Where the browser blocks storage (cookies turned off for the site), even reading
 * `localStorage` throws, and the app couldn't start. It then gets one in memory: the app works
 * until the page closes, and the first save tells the user so (`writeJson`).
 */
export function ensureStorage(view: { readonly localStorage: unknown }): void {
  try {
    if (view.localStorage) {
      return;
    }
  } catch {
    // blocked
  }
  Object.defineProperty(view, 'localStorage', { configurable: true, value: memoryStorage() });
}

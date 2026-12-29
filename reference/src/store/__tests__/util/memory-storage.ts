import { vi } from 'vitest';

/**
 * A `localStorage` for Node, kept in memory. Its keys can be listed, as a browser's can
 * (`Object.keys(localStorage)`), and `setItem` is a `vi.fn`, so tests can see or change writes.
 */
export function memoryStorage(saved: Record<string, string> = {}) {
  const entries = new Map(Object.entries(saved));
  const methods = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => void entries.set(key, String(value))),
    removeItem: (key: string) => void entries.delete(key),
    clear: () => entries.clear(),
  };
  return new Proxy(methods, {
    ownKeys: () => [...entries.keys()],
    getOwnPropertyDescriptor: (_, key) =>
      entries.has(String(key)) ? { enumerable: true, configurable: true } : undefined,
  });
}

/** Install a fresh `memoryStorage()` as the global `localStorage` and return it. */
export function installMemoryStorage(saved?: Record<string, string>) {
  const storage = memoryStorage(saved);
  vi.stubGlobal('localStorage', storage);
  return storage;
}

/** A `localStorage` that throws whatever is asked of it, as one a browser blocks does. */
export function installBlockedStorage() {
  const blocked = () => {
    throw new Error('blocked');
  };
  vi.stubGlobal('localStorage', new Proxy({}, { ownKeys: blocked, get: blocked }));
}

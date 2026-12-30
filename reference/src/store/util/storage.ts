/** The JSON saved under `key`, `null` if nothing is saved, or `undefined` if it does not parse. */
export function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return undefined;
  }
}

/** Who is told when a save does not reach storage. */
const failedListeners = new Set<() => void>();

/**
 * Calls `listener` each time a save fails, until the returned function is called. The stores
 * can't tell the user themselves: they return data and know nothing of the screen.
 */
export function onSaveFailed(listener: () => void): () => void {
  failedListeners.add(listener);
  return () => void failedListeners.delete(listener);
}

/**
 * Saves `value` under `key`. Storage can be full, or blocked in a private window: the app then
 * goes on with what it holds in memory, so a write never throws. It tells `onSaveFailed`
 * instead, here and not in each store, so that no store can forget to.
 */
export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    for (const listener of failedListeners) {
      listener();
    }
  }
}

/** The JSON saved under `key`, `null` if nothing is saved, or `undefined` if it does not parse. */
export function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return undefined;
  }
}

/**
 * Saves `value` under `key` and says whether it worked. Storage can be full, or blocked in a
 * private window: the app then goes on with what it holds in memory, so a write never throws.
 */
export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

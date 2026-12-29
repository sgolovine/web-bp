import { afterEach, expect, it, vi } from 'vitest';
import { ITEMS_KEY, KEY_PREFIX } from '../../../src/store/const/storage-keys.ts';
import { loadItems } from '../../../src/store/items.ts';
import { hasStarted } from '../../../src/store/started.ts';
import { fixture } from '../fixture.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** The app's storage, holding a save. */
function stubStorage(save: Record<string, string>) {
  const storage = new Map(Object.entries(save));
  vi.stubGlobal(
    'localStorage',
    new Proxy(
      {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
      {
        ownKeys: () => [...storage.keys()],
        getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
      },
    ),
  );
}

it('makes the same save every time', () => {
  expect(fixture(10)).toEqual(fixture(10));
  expect(JSON.parse(fixture(10)[ITEMS_KEY]).items).toHaveLength(10);
});

it('holds only keys of the app', () => {
  expect(Object.keys(fixture(1)).every((key) => key.startsWith(KEY_PREFIX))).toBe(true);
});

it('is a save the app reads: past the first-visit page, with every item', () => {
  stubStorage(fixture(100));
  expect(hasStarted()).toBe(true);
  const items = loadItems();
  expect(items).toHaveLength(100);
  // what the section tour waits for on Home
  expect(items.filter((item) => !item.done)).toHaveLength(67);
});

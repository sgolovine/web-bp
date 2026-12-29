import { expect, it } from 'vitest';
import { ITEMS_KEY } from '../const/storage-keys';
import { ensureStorage } from '../util/ensure-storage';

it("leaves the browser's storage alone", () => {
  const localStorage = {};
  const view = { localStorage };
  ensureStorage(view);
  expect(view.localStorage).toBe(localStorage);
});

it('keeps saves in memory where reading storage throws', () => {
  const view = Object.defineProperty({} as { localStorage: Storage }, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('blocked');
    },
  });
  ensureStorage(view);
  expect(view.localStorage.getItem(ITEMS_KEY)).toBeNull();
  view.localStorage.setItem(ITEMS_KEY, '{}');
  expect(view.localStorage.getItem(ITEMS_KEY)).toBe('{}');
  view.localStorage.removeItem(ITEMS_KEY);
  expect(view.localStorage.getItem(ITEMS_KEY)).toBeNull();
});

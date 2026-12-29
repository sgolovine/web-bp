import { afterEach, describe, expect, it, vi } from 'vitest';
import * as storageKeys from '../const/storage-keys';
import { ITEMS_KEY, KEY_PREFIX, SETTINGS_KEY, STARTED_KEY } from '../const/storage-keys';
import { hasStarted, markStarted } from '../started';
import { installBlockedStorage, installMemoryStorage } from './util/memory-storage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('hasStarted', () => {
  it('is false in a browser that holds nothing of the app', () => {
    installMemoryStorage();
    expect(hasStarted()).toBe(false);
    installMemoryStorage({ theme: 'dark', 'other:starter:': '1' });
    expect(hasStarted()).toBe(false);
  });

  it('is true with any save, also one from before the first-visit page', () => {
    for (const key of [ITEMS_KEY, SETTINGS_KEY, STARTED_KEY, 'starter:something-old:v1']) {
      installMemoryStorage({ [key]: 'x' });
      expect(hasStarted()).toBe(true);
    }
  });

  it('knows every key by its prefix', () => {
    const keys = Object.entries(storageKeys).filter(([name]) => name.endsWith('_KEY'));
    expect(keys.length).toBeGreaterThan(4);
    for (const [, key] of keys) {
      expect(key.startsWith(KEY_PREFIX)).toBe(true);
      // versioned, so that a new shape can get a new key
      expect(key).toMatch(/:v\d+$/);
    }
  });
});

describe('markStarted', () => {
  it('makes the browser one that has used the app', () => {
    installMemoryStorage();
    markStarted(new Date('2026-06-13T15:00:00.000Z'));
    expect(localStorage.getItem(STARTED_KEY)).toBe('2026-06-13T15:00:00.000Z');
    expect(hasStarted()).toBe(true);
  });
});

it('never throws when storage is blocked', () => {
  installBlockedStorage();
  expect(hasStarted()).toBe(false);
  expect(() => markStarted()).not.toThrow();
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../const/settings';
import { addItem, loadItems } from '../items';
import { loadSettings, setConfirm } from '../settings';
import { ensureStorage } from '../util/ensure-storage';
import { onSaveFailed, writeJson } from '../util/storage';
import { installBlockedStorage, installMemoryStorage } from './util/memory-storage';

/** What a browser throws from `setItem` when the site's storage is full. */
const full = () => {
  throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
};

const failed = vi.fn();
const stops = new Set<() => void>();
const listen = () => stops.add(onSaveFailed(failed));

beforeEach(() => {
  failed.mockClear();
});

afterEach(() => {
  for (const stop of stops) {
    stop();
  }
  stops.clear();
  vi.unstubAllGlobals();
});

describe('a save where the browser blocks storage', () => {
  it('goes to the storage in memory, and is told: it is gone when the page closes', () => {
    // as in such a browser: reading `window.localStorage` itself throws
    const view = Object.defineProperty({} as { localStorage: Storage }, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });
    ensureStorage(view);
    vi.stubGlobal('localStorage', view.localStorage);
    listen();
    const settings = setConfirm(DEFAULT_SETTINGS, 'deleteItem', false);
    expect(loadSettings()).toEqual(settings);
    expect(failed).toHaveBeenCalledTimes(1);
  });
});

describe('a save that fails', () => {
  it('is told to whoever listens, and does not throw', () => {
    installMemoryStorage().setItem.mockImplementation(full);
    listen();
    expect(() => writeJson('starter:probe:v1', { any: 'thing' })).not.toThrow();
    expect(failed).toHaveBeenCalledTimes(1);
  });

  it('is told for the settings and for the items, and the change still comes back', () => {
    installMemoryStorage().setItem.mockImplementation(full);
    listen();
    const settings = setConfirm(DEFAULT_SETTINGS, 'deleteItem', false);
    expect(settings.confirm.deleteItem).toBe(false);
    expect(failed).toHaveBeenCalledTimes(1);
    const items = addItem([], { name: 'Tea', note: '' });
    expect(items.map((item) => item.name)).toEqual(['Tea']);
    expect(failed).toHaveBeenCalledTimes(2);
    // nothing reached storage
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(loadItems()).toEqual([]);
  });

  it('is told where storage is blocked too', () => {
    installBlockedStorage();
    listen();
    setConfirm(DEFAULT_SETTINGS, 'deleteItem', false);
    expect(failed).toHaveBeenCalledTimes(1);
  });

  it('loses nothing once a later save works: a save holds the whole list', () => {
    installMemoryStorage().setItem.mockImplementationOnce(full);
    listen();
    const first = addItem([], { name: 'Tea', note: '' });
    expect(loadItems()).toEqual([]);
    const second = addItem(first, { name: 'Milk', note: '' });
    expect(loadItems()).toEqual(second);
    expect(failed).toHaveBeenCalledTimes(1);
  });
});

describe('a save that works', () => {
  it('tells nobody', () => {
    installMemoryStorage();
    listen();
    setConfirm(DEFAULT_SETTINGS, 'deleteItem', false);
    addItem([], { name: 'Tea', note: '' });
    expect(failed).not.toHaveBeenCalled();
  });
});

describe('onSaveFailed', () => {
  it('stops telling a listener that left', () => {
    installMemoryStorage().setItem.mockImplementation(full);
    const stop = onSaveFailed(failed);
    stop();
    writeJson('starter:probe:v1', 1);
    expect(failed).not.toHaveBeenCalled();
  });
});

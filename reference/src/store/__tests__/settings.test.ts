import { beforeEach, describe, expect, it } from 'vitest';
import { CONFIRM_IDS, DEFAULT_SETTINGS } from '../const/settings';
import { SETTINGS_KEY } from '../const/storage-keys';
import { loadSettings, setConfirm, setDevTools, setLanguage } from '../settings';
import { installBlockedStorage, installMemoryStorage } from './util/memory-storage';

beforeEach(() => {
  installMemoryStorage();
});

describe('loadSettings', () => {
  it('asks before everything with nothing saved', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(CONFIRM_IDS.every((id) => loadSettings().confirm[id])).toBe(true);
  });

  it('asks before anything missing or malformed', () => {
    const malformed = [
      '{',
      '[]',
      '3',
      '{"confirm":[]}',
      '{"confirm":{"deleteItem":0,"gone":false}}',
    ];
    for (const saved of malformed) {
      localStorage.setItem(SETTINGS_KEY, saved);
      expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('gives the defaults where storage is blocked, and a change still comes back', () => {
    installBlockedStorage();
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(setConfirm(DEFAULT_SETTINGS, 'deleteItem', false).confirm.deleteItem).toBe(false);
  });
});

describe('setConfirm', () => {
  it('turns one confirmation off and on again, and saves it', () => {
    const off = setConfirm(DEFAULT_SETTINGS, 'deleteItem', false);
    expect(off.confirm).toEqual({ ...DEFAULT_SETTINGS.confirm, deleteItem: false });
    expect(loadSettings()).toEqual(off);
    setConfirm(off, 'deleteItem', true);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('returns a new value and leaves the one it was given alone', () => {
    setConfirm(DEFAULT_SETTINGS, 'discardDraft', false);
    expect(DEFAULT_SETTINGS.confirm.discardDraft).toBe(true);
  });
});

describe('the language', () => {
  it('is saved beside the confirmations', () => {
    const quiet = setConfirm(DEFAULT_SETTINGS, 'deleteItem', false);
    const portuguese = setLanguage(quiet, 'pt-BR');
    expect(portuguese).toEqual({ ...quiet, language: 'pt-BR' });
    expect(loadSettings()).toEqual(portuguese);
  });

  it('is the system one when none is saved, or one this build does not have', () => {
    for (const language of [undefined, 'xx', 3]) {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ v: 1, confirm: { deleteItem: false }, language }),
      );
      expect(loadSettings().language).toBe('system');
      expect(loadSettings().confirm.deleteItem).toBe(false);
    }
  });
});

describe('setDevTools', () => {
  it('is off until turned on, whatever else was saved', () => {
    for (const saved of ['{"v":1}', '{"devTools":1}', '{"devTools":"true"}']) {
      localStorage.setItem(SETTINGS_KEY, saved);
      expect(loadSettings().devTools).toBe(false);
    }
  });

  it('saves on and off, and keeps the other settings', () => {
    const on = setDevTools(setConfirm(DEFAULT_SETTINGS, 'deleteItem', false), true);
    expect(loadSettings()).toEqual(on);
    expect(on.devTools).toBe(true);
    expect(on.confirm.deleteItem).toBe(false);
    setDevTools(on, false);
    expect(loadSettings().devTools).toBe(false);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { memoryStorage } from '../../store/__tests__/util/memory-storage';
import { ITEMS_KEY, STARTED_KEY } from '../../store/const/storage-keys';
import { isFirstVisit } from '../util/first-visit';

function browser({
  saved = {},
  installed = false,
}: {
  saved?: Record<string, string>;
  installed?: boolean;
}) {
  vi.stubGlobal('localStorage', memoryStorage(saved));
  vi.stubGlobal('window', { navigator: {}, matchMedia: () => ({ matches: installed }) });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isFirstVisit', () => {
  it('is true for a new browser', () => {
    browser({});
    expect(isFirstVisit()).toBe(true);
  });

  it('is false with a save, or once started', () => {
    browser({ saved: { [ITEMS_KEY]: '{}' } });
    expect(isFirstVisit()).toBe(false);
    browser({ saved: { [STARTED_KEY]: 'x' } });
    expect(isFirstVisit()).toBe(false);
  });

  it('is false in the installed app, which has a storage of its own on an iPhone', () => {
    browser({ installed: true });
    expect(isFirstVisit()).toBe(false);
  });
});

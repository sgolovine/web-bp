import { isRedirect } from '@tanstack/react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installMemoryStorage } from '../../store/__tests__/util/memory-storage';
import { DEFAULT_SETTINGS } from '../../store/const/settings';
import { setDevTools } from '../../store/settings';
import { requireDevTools } from '../util/require-dev-tools';

beforeEach(() => {
  installMemoryStorage();
  vi.stubGlobal('window', globalThis);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const refusal = () => {
  try {
    requireDevTools();
  } catch (error) {
    return error;
  }
};

it('goes to Info in every build, a dev build too, until the dev tools are on', () => {
  const refused = refusal();
  expect(isRedirect(refused) && refused.options.to).toBe('/menu/info');
  setDevTools(DEFAULT_SETTINGS, true);
  expect(refusal()).toBeUndefined();
});

it('lets the build through, which matches routes in Node, without a save', () => {
  vi.stubGlobal('window', undefined);
  expect(refusal()).toBeUndefined();
});

import { isRedirect } from '@tanstack/react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../store/const/settings';
import { loadSettings } from '../../store/settings';
import { requireDevTools } from '../util/require-dev-tools';

// The guard imports the settings store and reads the save itself. The test replaces that module,
// so each case says which settings the guard gets, with no storage and no save to build.
vi.mock('../../store/settings');

beforeEach(() => {
  vi.stubGlobal('window', globalThis);
  vi.mocked(loadSettings).mockReturnValue(DEFAULT_SETTINGS);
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
  vi.mocked(loadSettings).mockReturnValue({ ...DEFAULT_SETTINGS, devTools: true });
  expect(refusal()).toBeUndefined();
});

it('lets the build through, which matches routes in Node, without reading a save', () => {
  vi.stubGlobal('window', undefined);
  expect(refusal()).toBeUndefined();
  expect(loadSettings).not.toHaveBeenCalled();
});

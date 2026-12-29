import { expect, it } from 'vitest';
import { closeInstallHint, isInstallHintClosed } from '../install-hint';
import { installBlockedStorage, installMemoryStorage } from './util/memory-storage';

it('stays closed once the user closed it', () => {
  installMemoryStorage();
  expect(isInstallHintClosed()).toBe(false);
  closeInstallHint();
  expect(isInstallHintClosed()).toBe(true);
});

it('shows again, and never throws, where storage is blocked', () => {
  installBlockedStorage();
  expect(() => closeInstallHint()).not.toThrow();
  expect(isInstallHintClosed()).toBe(false);
});

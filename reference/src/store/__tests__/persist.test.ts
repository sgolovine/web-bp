import { beforeEach, expect, it, vi } from 'vitest';
import { requestPersistentStorage, resetPersistentStorageRequest } from '../util/persist';

beforeEach(resetPersistentStorageRequest);

it('asks the browser to keep the data, once for each page session', async () => {
  const storage = { persisted: vi.fn(async () => false), persist: vi.fn(async () => true) };
  await requestPersistentStorage(storage);
  await requestPersistentStorage(storage);
  expect(storage.persist).toHaveBeenCalledTimes(1);
});

it('does not ask when the data is kept already', async () => {
  const storage = { persisted: vi.fn(async () => true), persist: vi.fn(async () => true) };
  await requestPersistentStorage(storage);
  expect(storage.persist).not.toHaveBeenCalled();
});

it('never throws: not without the API, and not when the browser fails', async () => {
  await expect(requestPersistentStorage(undefined)).resolves.toBeUndefined();
  resetPersistentStorageRequest();
  await expect(requestPersistentStorage({})).resolves.toBeUndefined();
  resetPersistentStorageRequest();
  const failing = {
    persist: async () => {
      throw new Error('denied');
    },
  };
  await expect(requestPersistentStorage(failing)).resolves.toBeUndefined();
});

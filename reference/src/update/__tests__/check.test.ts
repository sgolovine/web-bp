import { describe, expect, it, vi } from 'vitest';
import type { RegistrationLike, WorkerLike } from '../../pwa';
import { checkForUpdate } from '../check';

/** A worker that has downloaded, or does (or fails to) once somebody listens. */
function worker(state: string, next?: string): WorkerLike {
  const current = vi.fn(() => state);
  return {
    get state() {
      return current();
    },
    addEventListener: (_type, listener) => {
      if (!next) {
        return;
      }
      queueMicrotask(() => {
        current.mockReturnValue(next);
        listener();
      });
    },
    postMessage: vi.fn(),
  };
}

const active = worker('activated');

function container(slots: Partial<RegistrationLike>) {
  const registration: RegistrationLike = {
    installing: null,
    waiting: null,
    active,
    addEventListener: vi.fn(),
    update: () => Promise.resolve(),
    ...slots,
  };
  return { getRegistration: () => Promise.resolve(registration) };
}

const releases = (version: string) =>
  vi.fn(async () =>
    Response.json([{ version, date: '2026-12-24', notes: { new: [], improved: [], fixed: [] } }]),
  );

describe('checkForUpdate', () => {
  it('finds nothing newer', async () => {
    expect(await checkForUpdate(container({}))).toBe('current');
  });

  it('finds a version that already waits', async () => {
    expect(await checkForUpdate(container({ waiting: worker('installed') }))).toBe('ready');
  });

  it('waits for the download', async () => {
    const slots = { installing: worker('installing', 'installed'), waiting: worker('installed') };
    expect(await checkForUpdate(container(slots))).toBe('ready');
  });

  it('says when the download or the check failed', async () => {
    const broken = { installing: worker('installing', 'redundant') };
    expect(await checkForUpdate(container(broken))).toBe('failed');
    const offline = { update: () => Promise.reject(new TypeError('offline')) };
    expect(await checkForUpdate(container(offline))).toBe('failed');
  });

  it('is no update on the first visit', async () => {
    const first = { installing: worker('installing', 'installed'), waiting: active, active: null };
    expect(await checkForUpdate(container(first))).toBe('current');
  });

  it('asks the releases without a service worker', async () => {
    const none = { getRegistration: () => Promise.resolve(undefined) };
    expect(await checkForUpdate(none, releases('99.0.0'))).toBe('ready');
    expect(await checkForUpdate(none, releases('0.0.0'))).toBe('current');
    const offline = () => Promise.reject(new TypeError('offline'));
    expect(await checkForUpdate(none, offline)).toBe('failed');
  });
});

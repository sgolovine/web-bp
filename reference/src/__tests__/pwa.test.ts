import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type RegistrationLike,
  registerServiceWorker,
  type VisibilityDocument,
  type WorkerLike,
} from '../pwa';

const FIVE_MINUTES_MS = 5 * 60 * 1000;

/** A service worker whose state the test moves on with `become`. */
function stubWorker(initial = 'installing') {
  const events = new EventTarget();
  const state = vi.fn(() => initial);
  const worker = {
    get state() {
      return state();
    },
    addEventListener: (type: string, listener: () => void) =>
      events.addEventListener(type, listener),
    postMessage: vi.fn(),
  } satisfies WorkerLike;
  const become = (next: string) => {
    state.mockReturnValue(next);
    events.dispatchEvent(new Event('statechange'));
  };
  return { worker, become };
}

type Slots = Pick<RegistrationLike, 'installing' | 'waiting' | 'active'>;

function setup(overrides: { isProd?: boolean; supported?: boolean; slots?: Partial<Slots> } = {}) {
  const none: Slots = { installing: null, waiting: null, active: stubWorker('activated').worker };
  const slots = vi.fn((): Slots => ({ ...none, ...overrides.slots }));
  const events = new EventTarget();
  const registration: RegistrationLike = {
    get installing() {
      return slots().installing;
    },
    get waiting() {
      return slots().waiting;
    },
    get active() {
      return slots().active;
    },
    addEventListener: (type, listener) => events.addEventListener(type, listener),
    update: vi.fn(() => Promise.resolve()),
  };
  const container = {
    register: vi.fn(() => Promise.resolve(registration)),
    addEventListener: (type: string, listener: () => void, options: { signal: AbortSignal }) =>
      events.addEventListener(type, listener, options),
  };
  const online = vi.fn(() => true);
  const visibility = vi.fn(() => 'visible');
  const doc: VisibilityDocument = {
    get visibilityState() {
      return visibility();
    },
    addEventListener: (type, listener, options) => events.addEventListener(type, listener, options),
  };
  const controller = new AbortController();
  const reload = vi.fn();
  const onUpdate = vi.fn<(accept: () => void) => void>();
  const emit = (type: string) => events.dispatchEvent(new Event(type));
  const setVisibility = (state: string) => {
    visibility.mockReturnValue(state);
    emit('visibilitychange');
  };
  /** The browser finds a new version; the test decides how its download ends. */
  const findUpdate = () => {
    const found = stubWorker();
    slots.mockReturnValue({ ...none, installing: found.worker });
    emit('updatefound');
    return {
      ...found,
      download: () => {
        slots.mockReturnValue({ ...none, waiting: found.worker });
        found.become('installed');
      },
      fail: () => {
        slots.mockReturnValue(none);
        found.become('redundant');
      },
    };
  };
  const run = () =>
    registerServiceWorker({
      onUpdate,
      signal: controller.signal,
      isProd: overrides.isProd ?? true,
      nav: {
        serviceWorker: overrides.supported === false ? undefined : container,
        get onLine() {
          return online();
        },
      },
      doc,
      win: {
        addEventListener: (type, listener, on) => events.addEventListener(type, listener, on),
      },
      loaded: () => Promise.resolve(),
      reload,
    });
  return {
    registration,
    container,
    slots,
    none,
    online,
    controller,
    reload,
    onUpdate,
    emit,
    findUpdate,
    run,
    show: () => setVisibility('visible'),
    hide: () => setVisibility('hidden'),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('registerServiceWorker', () => {
  it('registers nothing without service worker support or in the dev build', async () => {
    const unsupported = setup({ supported: false });
    await expect(unsupported.run()).resolves.toBeUndefined();
    const dev = setup({ isProd: false });
    await dev.run();
    expect(dev.container.register).not.toHaveBeenCalled();
  });

  it('logs a failed registration and does not throw', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { run, container } = setup();
    container.register.mockReturnValue(Promise.reject(new Error('register')));
    await expect(run()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('finding updates', () => {
  it('announces an update once it has downloaded', async () => {
    const { run, findUpdate, onUpdate } = setup();
    await run();
    const update = findUpdate();
    expect(onUpdate).not.toHaveBeenCalled();
    update.download();
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('announces every later deploy too, however long the page has been open', async () => {
    const { run, findUpdate, onUpdate } = setup();
    await run();
    vi.advanceTimersByTime(FIVE_MINUTES_MS);
    findUpdate().download();
    findUpdate().download();
    findUpdate().download();
    expect(onUpdate).toHaveBeenCalledTimes(3);
  });

  it('announces the retry of a download that failed', async () => {
    const { run, findUpdate, onUpdate } = setup();
    await run();
    findUpdate().fail();
    expect(onUpdate).not.toHaveBeenCalled();
    findUpdate().download();
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('announces an update that was already waiting or downloading at launch', async () => {
    const waiting = setup({ slots: { waiting: stubWorker('installed').worker } });
    await waiting.run();
    expect(waiting.onUpdate).toHaveBeenCalledTimes(1);

    const { worker, become } = stubWorker();
    const downloading = setup({ slots: { installing: worker } });
    await downloading.run();
    expect(downloading.onUpdate).not.toHaveBeenCalled();
    become('installed');
    expect(downloading.onUpdate).toHaveBeenCalledTimes(1);
  });

  it('stays quiet on the first visit, which has no version to update from', async () => {
    const { worker, become } = stubWorker();
    const { run, onUpdate } = setup({ slots: { installing: worker, active: null } });
    await run();
    become('installed');
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe('accepting an update', () => {
  async function offered() {
    const context = setup();
    await context.run();
    const update = context.findUpdate();
    update.download();
    return { ...context, update, accept: context.onUpdate.mock.calls[0][0] };
  }

  it('activates the worker and reloads once it takes control', async () => {
    const { accept, update, emit, reload } = await offered();
    accept();
    expect(update.worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(reload).not.toHaveBeenCalled();
    emit('controllerchange');
    emit('controllerchange');
    vi.advanceTimersByTime(5000);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads anyway when the worker never takes control', async () => {
    const { accept, emit, reload } = await offered();
    accept();
    vi.advanceTimersByTime(4999);
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    emit('controllerchange');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads at once when another tab has already activated it', async () => {
    const { accept, slots, none, reload } = await offered();
    slots.mockReturnValue(none);
    accept();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('activates the newest version, also from the first offer', async () => {
    const { accept, update, findUpdate } = await offered();
    const newer = findUpdate();
    newer.download();
    accept();
    expect(newer.worker.postMessage).toHaveBeenCalledTimes(1);
    expect(update.worker.postMessage).not.toHaveBeenCalled();
  });

  it('does not reload when a worker takes control without being accepted', async () => {
    const { emit, reload } = await offered();
    emit('controllerchange');
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('checking for updates', () => {
  it('checks when the app comes back to the foreground or online', async () => {
    const { run, registration, show, hide, emit } = setup();
    await run();
    hide();
    expect(registration.update).not.toHaveBeenCalled();
    show();
    expect(registration.update).toHaveBeenCalledTimes(1);
    emit('online');
    expect(registration.update).toHaveBeenCalledTimes(2);
  });

  it('checks every five minutes, only while on screen', async () => {
    const { run, registration, hide } = setup();
    await run();
    vi.advanceTimersByTime(FIVE_MINUTES_MS - 1);
    expect(registration.update).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(registration.update).toHaveBeenCalledTimes(1);
    hide();
    vi.advanceTimersByTime(FIVE_MINUTES_MS);
    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  it('skips the check while offline or while an update downloads', async () => {
    const offline = setup();
    await offline.run();
    offline.online.mockReturnValue(false);
    offline.show();
    expect(offline.registration.update).not.toHaveBeenCalled();

    const downloading = setup({ slots: { installing: stubWorker().worker } });
    await downloading.run();
    downloading.show();
    expect(downloading.registration.update).not.toHaveBeenCalled();
  });

  it('tries a failed check again after half a minute', async () => {
    const { run, registration, show } = setup();
    await run();
    vi.mocked(registration.update).mockRejectedValueOnce(new Error('unreachable'));
    show();
    await vi.advanceTimersByTimeAsync(29_999);
    expect(registration.update).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(registration.update).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(registration.update).toHaveBeenCalledTimes(2);
  });

  it('stops checking and announcing once aborted', async () => {
    const { run, registration, controller, show, findUpdate, onUpdate } = setup();
    await run();
    controller.abort();
    show();
    vi.advanceTimersByTime(FIVE_MINUTES_MS);
    findUpdate().download();
    expect(registration.update).not.toHaveBeenCalled();
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

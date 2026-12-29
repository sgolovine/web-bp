/** How often an app that is on screen checks for a new deploy. */
const CHECK_EVERY_MS = 5 * 60 * 1000;

/** How soon a check that couldn't reach the server is tried again. */
const RETRY_MS = 30 * 1000;

/** How long an accepted update gets to take over before the page reloads anyway. */
const TAKEOVER_MS = 5000;

/** The part of a `ServiceWorker` that the registration uses. */
export interface WorkerLike {
  readonly state: string;
  addEventListener(type: 'statechange', listener: () => void): void;
  postMessage(message: { type: 'SKIP_WAITING' }): void;
}

/** The part of a `ServiceWorkerRegistration` that the registration uses. */
export interface RegistrationLike {
  readonly installing: WorkerLike | null;
  readonly waiting: WorkerLike | null;
  readonly active: WorkerLike | null;
  addEventListener(type: 'updatefound', listener: () => void): void;
  update(): Promise<unknown>;
}

/** The part of `navigator.serviceWorker` that the registration uses. */
export interface ContainerLike {
  register(url: string): Promise<RegistrationLike>;
  addEventListener(
    type: 'controllerchange',
    listener: () => void,
    options: { signal: AbortSignal },
  ): void;
}

/** The part of `document` that the registration uses. */
export interface VisibilityDocument {
  readonly visibilityState: string;
  addEventListener(
    type: 'visibilitychange',
    listener: () => void,
    options: { signal: AbortSignal },
  ): void;
}

/** The part of `window` that the registration uses. */
export interface OnlineWindow {
  addEventListener(type: 'online', listener: () => void, options: { signal: AbortSignal }): void;
}

export interface RegisterServiceWorkerOptions {
  /**
   * Called once for each new version that has downloaded, also when an earlier one is still
   * waiting. `accept()` activates the newest and reloads the page.
   */
  onUpdate: (accept: () => void) => void;
  /** Aborting it stops the update checks and the `onUpdate` calls. */
  signal: AbortSignal;
  /** Default: `import.meta.env.PROD`. The dev server has no service worker. */
  isProd?: boolean;
  /** Default: `navigator`. */
  nav?: { readonly onLine: boolean; readonly serviceWorker?: ContainerLike };
  /** Default: `document`. */
  doc?: VisibilityDocument;
  /** Default: `window`. */
  win?: OnlineWindow;
  /** Resolves once the page has loaded, so the first download doesn't compete with it. */
  loaded?: () => Promise<void>;
  /** Default: `location.reload()`. */
  reload?: () => void;
}

async function pageLoaded(): Promise<void> {
  if (document.readyState === 'complete') {
    return;
  }
  await new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
}

/** Calls `onReady` once for every update that has downloaded, for as long as the page lives. */
function watchUpdates(registration: RegistrationLike, onReady: () => void): void {
  // Each worker is announced once, however often its state is looked at: at launch, on
  // `updatefound` and on each `statechange`. Without the set a waiting worker is offered twice.
  const announced = new WeakSet<WorkerLike>();
  const announce = (worker: WorkerLike) => {
    // without an active worker this is the first visit's install, not an update
    if (worker.state !== 'installed' || !registration.active || announced.has(worker)) {
      return;
    }
    announced.add(worker);
    onReady();
  };
  const watch = (worker: WorkerLike | null) => {
    if (!worker) {
      return;
    }
    worker.addEventListener('statechange', () => announce(worker));
    announce(worker);
  };
  // The listener stays for good: every later deploy fires it again, and so does the retry of
  // a download that failed.
  registration.addEventListener('updatefound', () => watch(registration.installing));
  // found before this page was listening, or downloaded in an earlier session and put off
  watch(registration.installing);
  watch(registration.waiting);
}

/** Checks for a new deploy on resume, on reconnecting and regularly while on screen. */
function scheduleChecks(
  registration: RegistrationLike,
  {
    signal,
    nav,
    doc,
    win,
  }: Required<Pick<RegisterServiceWorkerOptions, 'signal' | 'nav' | 'doc' | 'win'>>,
): void {
  const retry: { timer?: ReturnType<typeof setTimeout> } = {};
  const check = () => {
    clearTimeout(retry.timer);
    if (signal.aborted || doc.visibilityState !== 'visible') {
      return;
    }
    // a download is under way, or there is no network to ask
    if (registration.installing || !nav.onLine) {
      return;
    }
    // update() rejects when the server can't be reached
    registration.update().catch(() => {
      clearTimeout(retry.timer);
      // biome-ignore lint/plugin/no-reassignment: the one pending retry, which the next check replaces
      retry.timer = setTimeout(check, RETRY_MS);
    });
  };
  const interval = setInterval(check, CHECK_EVERY_MS);
  signal.addEventListener(
    'abort',
    () => {
      clearInterval(interval);
      clearTimeout(retry.timer);
    },
    { once: true },
  );
  doc.addEventListener('visibilitychange', check, { signal });
  win.addEventListener('online', check, { signal });
}

/**
 * Registers the service worker `/sw.js` (written by scripts/build-sw/build-sw.ts) in the
 * production build and offers each new deploy through `onUpdate`.
 *
 * The browser only looks for a new service worker on a navigation, and an installed app on iOS
 * resumes from memory instead of navigating, so it can go days without checking. This checks
 * whenever the app comes back to the foreground or online, and every few minutes while it is
 * on screen.
 *
 * It listens to the browser's own events, not `workbox-window`: that stops listening after the
 * first update it finds in a page open for over a minute, so later deploys, and the retry of a
 * failed download, went unannounced.
 *
 * A new version waits for the user to accept it (the update sheet) instead of taking over on
 * its own, so it never reloads the page in the middle of something. Accepting tells the
 * waiting worker to skip waiting and reloads once it controls the page. If that never happens,
 * the page reloads anyway after a few seconds; if another tab has already activated it, at
 * once.
 *
 * It never throws: a failed registration is logged with `console.warn`.
 */
export async function registerServiceWorker(options: RegisterServiceWorkerOptions): Promise<void> {
  const isProd = options.isProd ?? import.meta.env.PROD;
  const nav = options.nav ?? (typeof navigator === 'undefined' ? undefined : navigator);
  const container = nav?.serviceWorker;
  if (!isProd || !nav || !container) {
    return;
  }

  const { signal } = options;
  const reload = options.reload ?? (() => window.location.reload());

  try {
    await (options.loaded ?? pageLoaded)();
    if (signal.aborted) {
      return;
    }
    const registration = await container.register('/sw.js');
    if (signal.aborted) {
      return;
    }

    const accept = () => {
      // read now, not when the offer was made: it is the newest one, also from an older offer
      const { waiting } = registration;
      if (!waiting) {
        // another tab has already activated it: nothing to message, and no event will come
        reload();
        return;
      }
      const finished = new AbortController();
      const finish = () => {
        finished.abort();
        clearTimeout(fallback);
        reload();
      };
      const fallback = setTimeout(finish, TAKEOVER_MS);
      // Only now, and once: with clientsClaim on, the first visit's worker also fires
      // `controllerchange`, and a reload nobody asked for must not follow from that.
      container.addEventListener('controllerchange', finish, { signal: finished.signal });
      waiting.postMessage({ type: 'SKIP_WAITING' });
    };
    watchUpdates(registration, () => {
      if (!signal.aborted) {
        options.onUpdate(accept);
      }
    });
    scheduleChecks(registration, {
      signal,
      nav,
      doc: options.doc ?? document,
      win: options.win ?? window,
    });
  } catch (error) {
    console.warn('Service worker registration failed', error);
  }
}

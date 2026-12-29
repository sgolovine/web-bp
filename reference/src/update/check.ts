import type { RegistrationLike, WorkerLike } from '../pwa';
import { loadNews, loadReleases } from './news';
import type { UpdateCheck } from './types';

/** The part of `navigator.serviceWorker` that a check uses. */
interface RegistrationSource {
  getRegistration(): Promise<RegistrationLike | undefined>;
}

/** Resolves once `worker` has downloaded, or failed to. */
function downloaded(worker: WorkerLike): Promise<void> {
  return new Promise((resolve) => {
    const settle = () => {
      if (worker.state !== 'installing') {
        resolve();
      }
    };
    worker.addEventListener('statechange', settle);
    settle();
  });
}

/** Without a service worker (the dev server, some private windows) the releases tell. */
async function checkReleases(request: typeof fetch): Promise<UpdateCheck> {
  if ((await loadReleases(request)) === null) {
    return 'failed';
  }
  return (await loadNews(undefined, request)) ? 'ready' : 'current';
}

/**
 * Looks for a new version because the user asked, and waits for its download. `ready` also
 * covers one that was already waiting, such as one they put off. Never throws.
 */
export async function checkForUpdate(
  container: RegistrationSource | undefined = navigator.serviceWorker,
  request: typeof fetch = fetch,
): Promise<UpdateCheck> {
  try {
    const registration = await container?.getRegistration();
    if (!registration) {
      return await checkReleases(request);
    }
    await registration.update();
    const { installing } = registration;
    if (installing) {
      await downloaded(installing);
    }
    // without an active worker this is the first visit, not an update
    if (registration.waiting && registration.active) {
      return 'ready';
    }
    return installing?.state === 'redundant' ? 'failed' : 'current';
  } catch {
    // offline, or the server can't be reached
    return 'failed';
  }
}

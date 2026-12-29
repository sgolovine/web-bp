import { OPEN_LAYERS, QUIET_CHECK_MS } from './const';
import { isQuiet } from './util';

/** What counts as the user touching the app. */
const INPUTS = ['pointerdown', 'pointerup', 'keydown', 'wheel', 'touchmove'];

/**
 * Resolves at the first moment, from `snoozedUntil` on, when the user isn't in the middle of
 * something: the app is on screen, nothing is open over the page (`OPEN_LAYERS`), `inTask()`
 * is false, and they haven't touched it for a moment. Never resolves once `signal` aborts.
 *
 * `inTask` says whether the screen is one a reload would throw away. The caller passes it, so
 * this file knows no route: here it is `useInFullScreenTask` (src/ui/use-full-screen.ts), which
 * reads what each route says of itself.
 */
export function quietMoment(
  signal: AbortSignal,
  inTask: () => boolean,
  snoozedUntil = 0,
): Promise<void> {
  return new Promise((resolve) => {
    const input = { last: Date.now() };
    const finished = new AbortController();
    const until = AbortSignal.any([signal, finished.signal]);
    if (until.aborted) {
      return;
    }
    const touched = () => {
      // biome-ignore lint/plugin/no-reassignment: the time of the latest input, written by its listeners
      input.last = Date.now();
    };
    for (const type of INPUTS) {
      window.addEventListener(type, touched, { signal: until, passive: true, capture: true });
    }

    const timer = setInterval(() => {
      const quiet = isQuiet({
        now: Date.now(),
        lastInput: input.last,
        snoozedUntil,
        visible: document.visibilityState === 'visible',
        busy: inTask() || document.querySelector(OPEN_LAYERS) !== null,
      });
      if (!quiet) {
        return;
      }
      finished.abort();
      resolve();
    }, QUIET_CHECK_MS);
    until.addEventListener('abort', () => clearInterval(timer), { once: true });
  });
}

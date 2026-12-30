import { OPEN_LAYERS, QUIET_CHECK_MS } from './const';
import type { QuietDocument, QuietWindow } from './types';
import { isQuiet } from './util';

/** What counts as the user touching the app. */
const INPUTS = ['pointerdown', 'pointerup', 'keydown', 'wheel', 'touchmove'] as const;

/**
 * Resolves at the first moment, from `snoozedUntil` on, when the user isn't in the middle of
 * something: the app is on screen, nothing is open over the page (`OPEN_LAYERS`), `inTask()`
 * is false, and they haven't touched it for a moment. Never resolves once `signal` aborts.
 *
 * `inTask` says whether the screen is one a reload would throw away. The caller passes it, so
 * this file knows no route: here it is `useInFullScreenTask` (src/ui/use-full-screen.ts), which
 * reads what each route says of itself.
 *
 * `win` and `doc` are the page's own, except in the test.
 */
export function quietMoment(
  signal: AbortSignal,
  inTask: () => boolean,
  snoozedUntil = 0,
  win: QuietWindow = window,
  doc: QuietDocument = document,
): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      return;
    }
    const input = { last: Date.now() };
    // One controller of this wait's own ends the listeners and the timer, whether the moment
    // came or the caller gave up. Not `AbortSignal.any([signal, …])`: Safari has that only
    // from 17.4, and where it is missing the call throws in here, where nothing reports it.
    // The sheet then never opened by itself, and no error was ever seen.
    const ended = new AbortController();
    signal.addEventListener('abort', () => ended.abort(), { once: true, signal: ended.signal });

    const touched = () => {
      // biome-ignore lint/plugin/no-reassignment: the time of the latest input, written by its listeners
      input.last = Date.now();
    };
    for (const type of INPUTS) {
      win.addEventListener(type, touched, { signal: ended.signal, passive: true, capture: true });
    }

    const timer = setInterval(() => {
      const quiet = isQuiet({
        now: Date.now(),
        lastInput: input.last,
        snoozedUntil,
        visible: doc.visibilityState === 'visible',
        busy: inTask() || doc.querySelector(OPEN_LAYERS) !== null,
      });
      if (!quiet) {
        return;
      }
      ended.abort();
      resolve();
    }, QUIET_CHECK_MS);
    ended.signal.addEventListener('abort', () => clearInterval(timer), { once: true });
  });
}

/**
 * Checks the checker:
 *
 *   pnpm perf:verify
 *
 * It blocks a blank page's main thread for 200 ms and expects the probe to see the stall and
 * the scoring to call it a warning. Run it after changing probe.js, util.ts or the thresholds,
 * and after a browser upgrade: a gate that can't see a slowdown passes everything.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { PROBE_FILE } from './const.ts';
import type { Trial } from './types.ts';
import { compare, median, summarize } from './util.ts';

/** How long the page is blocked: far above the warning's 30 ms, so the answer is never close. */
const STALL_MS = 200;
/** How much of it must show up as one long gap between frames. */
const SEEN_MS = 190;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addInitScript({ path: PROBE_FILE });
  await page.goto('data:text/html,probe-verification');
  const sample = async (delay: number): Promise<Trial> => {
    const frames = await page.evaluate(async (milliseconds) => {
      const start = performance.now();
      for (const _ of Array.from({ length: 10 })) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      // Deliberately block this disposable page to exercise the actual frame sampler.
      const until = performance.now() + milliseconds;
      while (performance.now() < until) {
        /* simulate a slow synchronous render */
      }
      return window.readFrames(start);
    }, delay);
    const cadence = median(frames.gaps);
    return { cadence, resources: {}, phases: { probe: summarize(frames, cadence) } };
  };
  const base = await sample(0);
  const candidate = await sample(STALL_MS);
  const rows = compare([{ base, candidate }]);
  assert(
    candidate.phases.probe.worst >= SEEN_MS,
    'Injected stall did not appear in the frame gaps',
  );
  assert(
    rows.some((row) => row.metric === 'ms' && row.warning),
    'Injected delay did not trigger a warning',
  );
  console.log(`Detected a ${STALL_MS} ms main-thread stall`, rows);
} finally {
  await browser.close();
}

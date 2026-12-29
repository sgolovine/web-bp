import type { Browser } from 'playwright';
import {
  CADENCE_FRAMES,
  CADENCE_JITTER,
  CADENCE_MAX_MS,
  CADENCE_MIN_MS,
  CADENCE_ODD_FRAMES,
  DEVICE_SCALE,
  PROBE_FILE,
  STEP_TIMEOUT_MS,
  VIEWPORT,
} from './const.ts';
import { readResources } from './read-resources.ts';
import type { Frames, Scenario, Trial } from './types.ts';
import { median, summarize } from './util.ts';

declare global {
  interface Window {
    /** The probe's reader (probe.js). */
    readFrames: (start: number) => Promise<Frames>;
  }
}

/** The steps whose clock starts with the document, not with an action on it. */
const FROM_NAVIGATION = ['startup', 'warm-reload'];

/**
 * Runs one journey once on one build, in a browser profile of its own: a phone-sized screen, the
 * journey's save in storage, English, UTC, and no service worker, so that every file comes from
 * the build's server and a worker's cache can't hide a slow one. With `trace`, saves a
 * Playwright trace there.
 */
export async function runTrial(
  browser: Browser,
  origin: string,
  scenario: Scenario,
  save: Readonly<Record<string, string>>,
  trace?: string,
): Promise<Trial> {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: DEVICE_SCALE,
    reducedMotion: 'no-preference',
    serviceWorkers: 'block',
    locale: 'en-US',
    timezoneId: 'UTC',
    storageState: {
      cookies: [],
      origins: [
        { origin, localStorage: Object.entries(save).map(([name, value]) => ({ name, value })) },
      ],
    },
  });
  try {
    if (trace) {
      await context.tracing.start({ screenshots: true, snapshots: true });
    }
    await context.addInitScript({ path: PROBE_FILE });
    const page = await context.newPage();
    page.setDefaultTimeout(STEP_TIMEOUT_MS);
    const errors = new Set<string>();
    page.on('pageerror', (error) => errors.add(error.message));
    const phases = new Map<string, Frames>();
    const atStartup = new Map<string, number>();
    try {
      // The idle frame time, on a page that does nothing: what "a slow frame" is measured
      // against. A machine that can't keep it steady can't measure anything else either.
      await page.goto('data:text/html,calibration');
      const idle = await page.evaluate(async (frames) => {
        const start = performance.now();
        for (const _ of Array.from({ length: frames })) {
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        return window.readFrames(start);
      }, CADENCE_FRAMES);
      const cadence = median(idle.gaps);
      const odd = idle.gaps.filter((gap) => Math.abs(gap - cadence) > cadence * CADENCE_JITTER);
      if (cadence < CADENCE_MIN_MS || cadence > CADENCE_MAX_MS || odd.length > CADENCE_ODD_FRAMES) {
        throw new Error('Unstable idle frame cadence');
      }

      await page.goto(origin + scenario.route, { waitUntil: 'commit' });
      await scenario.run(page, async (phase, action) => {
        if (phases.has(phase)) {
          throw new Error(`Duplicate phase ${phase}`);
        }
        const start = FROM_NAVIGATION.includes(phase)
          ? 0
          : await page.evaluate(() => performance.now());
        await action();
        phases.set(phase, await page.evaluate((time) => window.readFrames(time), start));
        if (phase === 'startup') {
          // What a launch downloads. Read now and not at the end: after a reload the files
          // come from the browser's cache, and those count as no bytes.
          const { jsBytes } = await readResources(page);
          atStartup.set('startup.jsBytes', jsBytes);
        }
      });
      // an error the page threw is a broken journey, whatever its timings say
      if (errors.size > 0) {
        throw new Error([...errors].join('\n'));
      }
      return {
        cadence,
        resources: { ...(await readResources(page)), ...Object.fromEntries(atStartup) },
        phases: Object.fromEntries(
          [...phases].map(([name, frames]) => [name, summarize(frames, cadence)]),
        ),
      };
    } catch (error) {
      // where it stopped and what was on screen: enough to see which check failed
      const body = await page.locator('body').textContent();
      console.error(page.url(), body?.slice(-450), [...errors]);
      throw error;
    }
  } finally {
    try {
      if (trace) {
        await context.tracing.stop({ path: trace });
      }
    } finally {
      await context.close();
    }
  }
}

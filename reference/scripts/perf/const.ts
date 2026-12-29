import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Where the reports go, a folder for each run. Git ignores it. */
export const RESULTS_DIR = 'perf-results';

/** What `--base` is when it isn't given: the branch a change is measured against. */
export const DEFAULT_BASE = 'origin/main';

/** How many times each journey runs on both builds: a quick look, and enough to trust. */
export const SMOKE_PAIRS = 5;
export const FULL_PAIRS = 15;

/** A phone: the screen the app is designed for. */
export const VIEWPORT = { width: 375, height: 812 };
export const DEVICE_SCALE = 2;

/** How long one step of a journey may take before the journey counts as broken. */
export const STEP_TIMEOUT_MS = 10_000;

/**
 * When a slower time is a warning: the middle paired change is at least this many
 * milliseconds and this share of the base. Both, so that neither 30 ms on a second-long step
 * nor 12% of a 40 ms one raises it.
 */
export const WARN_MS = 30;
export const WARN_SHARE = 0.1;
/** Or this many percentage points more slow frames. */
export const WARN_SLOW_POINTS = 3;
/**
 * Slow frames are judged only in a step with at least this many frames, so that one frame
 * weighs less than the threshold. In a shorter step a single frame is 5 to 25 points: two
 * builds of the same code then differ by more than the threshold, run after run.
 */
export const SLOW_FRAMES_MIN = Math.ceil(100 / WARN_SLOW_POINTS);

/** A frame is slow when it took this many times the idle frame. */
export const SLOW_FRAME = 1.5;

/**
 * The idle frame time a trial must start from, in milliseconds: between a 240 Hz and a 30 Hz
 * screen, and steady. Outside that the machine is too busy to measure on.
 */
export const CADENCE_MIN_MS = 4;
export const CADENCE_MAX_MS = 35;
/** How far a frame may be from the middle one, as a share of it, and how many may be further. */
export const CADENCE_JITTER = 0.4;
export const CADENCE_ODD_FRAMES = 6;
/** How many idle frames the calibration watches. */
export const CADENCE_FRAMES = 20;
/** Both builds of a pair must have run at the same refresh rate, within this share. */
export const CADENCE_MATCH = 0.15;

/** The script every trial's page gets before the app's own: the frame sampler. */
export const PROBE_FILE = 'scripts/perf/probe.js';

/**
 * One measuring run on this machine at a time, across every checkout of the app: two runs
 * side by side time each other's builds and report slowdowns that aren't there.
 */
export const LOCK_FILE = join(tmpdir(), 'starter-perf.lock');
/** How often a waiting run looks at the lock again. */
export const LOCK_WAIT_MS = 2000;

/** The day the saves of the journeys are made on, so every run gets the same save. */
export const FIXTURE_NOW = new Date('2026-01-01T12:00:00Z');

/** What is measured in each step of a journey. */
export const METRICS = ['ms', 'slowPercent', 'worst', 'longTasks'] as const;

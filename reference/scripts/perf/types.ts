import type { Page } from 'playwright';
import type { METRICS } from './const.ts';

/** What the probe saw between the start of a step and the frame after it was done. */
export interface Frames {
  /** From the start of the step to that frame, in milliseconds. */
  readonly ms: number;
  /** The time between each frame and the next. */
  readonly gaps: readonly number[];
  /** Main-thread tasks of 50 ms or more that began in the step. */
  readonly longTasks: number;
}

/** One step of a journey, measured. */
export interface Sample extends Frames {
  /** The share of frames that took over 1.5 times the idle frame, in percent. */
  readonly slowPercent: number;
  /** The longest gap between two frames, in milliseconds. */
  readonly worst: number;
}

/** One run of a journey on one build. */
export interface Trial {
  /** The idle frame time on a blank page before the journey, in milliseconds. */
  readonly cadence: number;
  /** The steps by name, in the order they ran. */
  readonly phases: Readonly<Record<string, Sample>>;
  /**
   * Sizes at the end, DOM nodes and the JavaScript loaded, and the JavaScript a measured launch
   * downloaded. For reading, never judged.
   */
  readonly resources: Readonly<Record<string, number>>;
}

/** The same journey on both builds, one right after the other. */
export interface Pair {
  readonly base: Trial;
  readonly candidate: Trial;
}

export type Metric = (typeof METRICS)[number];

/** One metric of one step over all pairs. */
export interface Row {
  readonly phase: string;
  readonly metric: Metric;
  /** The middle value of each build. */
  readonly base: number;
  readonly candidate: number;
  /** The middle of the paired changes, which is not always `candidate - base`. */
  readonly delta: number;
  /** How far the paired changes are from their middle: the noise. */
  readonly spread: number;
  /** Whether a change in it can be a warning. The rest is shown for reading only. */
  readonly judged: boolean;
  readonly warning: boolean;
}

/**
 * `warning`: slower in both batches. `inconclusive`: in one of them. `info`: a metric that is
 * shown and never judged.
 */
export type Status = 'pass' | 'info' | 'inconclusive' | 'warning';

/**
 * Times a step: runs `action`, which must end with a check that the step is done. The clock
 * starts at the action. A step that loads the document, a launch or a reload, says so with
 * `fromLoad`: its clock starts with that load, since the old document's clock is gone. A launch
 * measured that way also gets a `<step>.jsBytes` row: the JavaScript a launch downloads.
 */
export type Measure = (
  phase: string,
  action: () => Promise<unknown>,
  options?: { readonly fromLoad?: boolean },
) => Promise<void>;

/** One journey: what a user does, and how the script knows each step worked. */
export interface Scenario {
  /** Where it starts. */
  readonly route: string;
  /** How many items the save holds. */
  readonly items: number;
  /** In the quick run too (`pnpm perf`). Only for common, fast paths. */
  readonly smoke?: boolean;
  /**
   * A source file the journey needs. A base without it can't run the journey, so only the
   * candidate is timed and the report says "new coverage".
   */
  readonly featureFile?: string;
  run(page: Page, measure: Measure): Promise<void>;
}

import {
  METRICS,
  SLOW_FRAME,
  SLOW_FRAMES_MIN,
  WARN_MS,
  WARN_SHARE,
  WARN_SLOW_POINTS,
} from './const.ts';
import type { Frames, Pair, Row, Sample, Status } from './types.ts';

/**
 * The middle value. Throws on no values or a value that is not a number: a hole in the data is
 * a failure, not a zero.
 */
export function median(values: readonly number[]): number {
  if (values.length === 0 || !values.every(Number.isFinite)) {
    throw new Error('Missing or invalid samples');
  }
  const ordered = values.toSorted((left, right) => left - right);
  const lower = ordered[Math.floor((ordered.length - 1) / 2)];
  const upper = ordered[Math.floor(ordered.length / 2)];
  return (lower + upper) / 2;
}

/**
 * One step's frames as a sample. A frame is slow against `cadence`, the idle frame time of this
 * trial, so that a 120 Hz and a 60 Hz screen are judged alike.
 */
export function summarize({ ms, gaps, longTasks }: Frames, cadence: number): Sample {
  const valid =
    Number.isFinite(cadence) &&
    cadence > 0 &&
    gaps.length > 0 &&
    Number.isFinite(ms) &&
    ms > 0 &&
    gaps.every((gap) => Number.isFinite(gap) && gap > 0);
  if (!valid) {
    throw new Error('Invalid measurement');
  }
  return {
    ms,
    gaps,
    slowPercent: (100 * gaps.filter((gap) => gap > cadence * SLOW_FRAME).length) / gaps.length,
    worst: Math.max(...gaps),
    longTasks,
  };
}

/**
 * Every metric of every step, base against candidate. The change is the middle of the paired
 * differences, not the difference of the middles: each pair ran back to back, so what the
 * machine was doing at that moment cancels out, and one odd pair doesn't decide.
 *
 * Two metrics are judged: the time, and the slow frames where the step has enough frames to
 * count them. The longest gap and the long tasks are for reading a report, since one stray
 * frame moves them.
 */
export function compare(pairs: readonly Pair[]): Row[] {
  if (pairs.length === 0) {
    throw new Error('No paired runs');
  }
  const phases = Object.keys(pairs[0].base.phases);
  if (phases.length === 0) {
    throw new Error('No measurement windows');
  }
  const sameSteps = pairs
    .flatMap(({ base, candidate }) => [base, candidate])
    .every(
      (trial) =>
        Object.keys(trial.phases).length === phases.length &&
        phases.every((phase) => Object.hasOwn(trial.phases, phase)),
    );
  if (!sameSteps) {
    throw new Error('Mismatched measurement windows');
  }
  return phases.flatMap((phase) => {
    // the shorter side decides whether slow frames can be counted: see `SLOW_FRAMES_MIN`
    const frames = Math.min(
      median(pairs.map((pair) => pair.base.phases[phase].gaps.length)),
      median(pairs.map((pair) => pair.candidate.phases[phase].gaps.length)),
    );
    return METRICS.map((metric) => {
      const base = pairs.map((pair) => pair.base.phases[phase][metric]);
      const candidate = pairs.map((pair) => pair.candidate.phases[phase][metric]);
      const changes = candidate.map((value, index) => value - base[index]);
      const delta = median(changes);
      const judged = metric === 'ms' || (metric === 'slowPercent' && frames >= SLOW_FRAMES_MIN);
      const slower =
        metric === 'ms'
          ? delta >= Math.max(WARN_MS, median(base) * WARN_SHARE)
          : delta >= WARN_SLOW_POINTS;
      return {
        phase,
        metric,
        base: median(base),
        candidate: median(candidate),
        delta,
        spread: median(changes.map((change) => Math.abs(change - delta))),
        judged,
        warning: judged && slower,
      };
    });
  });
}

/**
 * The verdict on each row of the first batch, given the batch that repeated it (run only when
 * the first one warned). A warning needs the same breach twice; once is inconclusive, since a
 * busy machine can produce it.
 */
export function judge(
  first: readonly Row[],
  second?: readonly Row[],
): (Row & { status: Status })[] {
  return first.map((row, index) => {
    const again = second?.[index].warning ?? false;
    return { ...row, status: statusOf(row, again) };
  });
}

function statusOf(row: Row, again: boolean): Status {
  if (row.warning && again) {
    return 'warning';
  }
  if (row.warning || again) {
    return 'inconclusive';
  }
  return row.judged ? 'pass' : 'info';
}

/** Runs `task` for each item, one after the other, and gives the results in order. */
export function inTurn<Item, Result>(
  items: readonly Item[],
  task: (item: Item, index: number) => Promise<Result>,
): Promise<Result[]> {
  return items.reduce<Promise<Result[]>>(
    async (earlier, item, index) => [...(await earlier), await task(item, index)],
    Promise.resolve([]),
  );
}

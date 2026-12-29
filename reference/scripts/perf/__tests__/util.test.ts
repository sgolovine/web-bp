import { expect, it } from 'vitest';
import type { Row, Trial } from '../types.ts';
import { compare, inTurn, judge, median, summarize } from '../util.ts';

const frames = (ms: number, gaps: number[] = [16, 16, 32], longTasks = 0) => ({
  ms,
  gaps,
  longTasks,
});
const trial = (ms: number): Trial => ({
  cadence: 16,
  resources: {},
  phases: { start: summarize(frames(ms), 16) },
});

it('uses paired changes and tolerates an isolated spike', () => {
  const pairs = [100, 120, 1000].map((ms) => ({ base: trial(100), candidate: trial(ms) }));
  expect(compare(pairs)[0]).toMatchObject({ delta: 20, warning: false });
  expect(compare([{ base: trial(100), candidate: trial(180) }])[0].warning).toBe(true);
});

it('warns only when a step is slower by both 30 ms and a tenth', () => {
  const slower = (base: number, candidate: number) =>
    compare([{ base: trial(base), candidate: trial(candidate) }])[0].warning;
  // 12% of a short step, but 6 ms
  expect(slower(50, 56)).toBe(false);
  // 40 ms, but 4% of a long step
  expect(slower(1000, 1040)).toBe(false);
  expect(slower(1000, 1100)).toBe(true);
  expect(slower(100, 130)).toBe(true);
  // faster is never a warning
  expect(slower(1000, 500)).toBe(false);
});

it('normalizes gaps for refresh rate', () => {
  expect(summarize(frames(32, [16, 16]), 8).slowPercent).toBe(100);
  expect(summarize(frames(32, [16, 16]), 16).slowPercent).toBe(0);
});

it('rejects missing data', () => {
  expect(() => median([])).toThrow();
  expect(() => compare([])).toThrow();
  expect(() => summarize(frames(100, []), 16)).toThrow();
});

it('rejects mismatched phases and invalid frame samples', () => {
  expect(() => compare([{ base: trial(100), candidate: { ...trial(100), phases: {} } }])).toThrow(
    /Mismatched/,
  );
  expect(() => summarize(frames(30, [Infinity]), 16)).toThrow();
  expect(() => summarize(frames(30, [16]), 0)).toThrow();
});

it('distinguishes a repeated stall from extra time on a long interaction', () => {
  const baseline = trial(1000);
  const candidate = {
    ...trial(1050),
    phases: { start: summarize(frames(1050, [16, 32, 32], 1), 16) },
  };
  const rows = compare([{ base: baseline, candidate }]);
  expect(rows.find((row) => row.metric === 'ms')?.warning).toBe(false);
  expect(rows.find((row) => row.metric === 'slowPercent')?.warning).toBe(true);
});

it('calls a warning only what both batches saw', () => {
  const row = (metric: Row['metric'], warning: boolean): Row => ({
    phase: 'start',
    metric,
    base: 100,
    candidate: 150,
    delta: 50,
    spread: 0,
    warning,
  });
  const first = [row('ms', true), row('slowPercent', true), row('worst', false)];
  const second = [row('ms', true), row('slowPercent', false), row('worst', false)];
  expect(judge(first, second).map(({ status }) => status)).toEqual([
    'warning',
    'inconclusive',
    'info',
  ]);
  // the first batch was clean, so there was no second one
  expect(judge([row('ms', false), row('longTasks', false)]).map(({ status }) => status)).toEqual([
    'pass',
    'info',
  ]);
  // only the repeat warned: still not twice
  expect(judge([row('ms', false)], [row('ms', true)])[0].status).toBe('inconclusive');
});

it('runs tasks one after the other, in order', async () => {
  const log: string[] = [];
  const results = await inTurn([30, 10, 20], async (delay, index) => {
    log.push(`start ${index}`);
    await new Promise((resolve) => setTimeout(resolve, delay));
    log.push(`end ${index}`);
    return delay * 2;
  });
  expect(results).toEqual([60, 20, 40]);
  expect(log).toEqual(['start 0', 'end 0', 'start 1', 'end 1', 'start 2', 'end 2']);
});

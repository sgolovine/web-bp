/**
 * Compares the speed of this checkout with a base, journey by journey:
 *
 *   pnpm perf [--full] [--base <ref>] [--scenario <id>] [--pairs <n>] [--trace]
 *
 * It builds both for production, serves them side by side and runs the journeys in
 * scenarios.ts on each in Chromium, in pairs. The base is where HEAD left `origin/main`, or
 * `--base`. The report goes to perf-results/<time>/report.md, with every sample in
 * report.json beside it. A slower time is a warning, which is advice; a journey that breaks is
 * a failure, which exits non-zero. `--full` runs every journey with more pairs, `--trace` saves
 * a Playwright trace of the candidate. See AGENTS.md, Performance.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { cpus, platform, release } from 'node:os';
import { parseArgs } from 'node:util';
import { type Browser, chromium } from 'playwright';
import { APP_NAME } from '../../src/ui/const/app-name.ts';
import { assertAtRoot, git, withBuilds } from './builds.ts';
import {
  CADENCE_MATCH,
  DEFAULT_BASE,
  DEVICE_SCALE,
  FULL_PAIRS,
  RESULTS_DIR,
  SMOKE_PAIRS,
  VIEWPORT,
} from './const.ts';
import { fixture } from './fixture.ts';
import { withLock } from './lock.ts';
import { scenarios } from './scenarios.ts';
import { runTrial } from './trial.ts';
import type { Pair, Scenario } from './types.ts';
import { compare, inTurn, judge, median } from './util.ts';

/** What one journey came to: its part of report.json and of report.md. */
interface Outcome {
  readonly id: string;
  readonly report: unknown;
  readonly summary: string;
  readonly failed: boolean;
}

const { values } = parseArgs({
  options: {
    full: { type: 'boolean' },
    trace: { type: 'boolean' },
    base: { type: 'string' },
    scenario: { type: 'string' },
    pairs: { type: 'string' },
  },
});
const count = Number(values.pairs ?? (values.full ? FULL_PAIRS : SMOKE_PAIRS));
if (!Number.isSafeInteger(count) || count < 1) {
  throw new Error('Expected a positive --pairs count');
}
const selected = Object.entries(scenarios).filter(([id, scenario]) =>
  values.scenario ? id === values.scenario : values.full || scenario.smoke,
);
if (selected.length === 0) {
  throw new Error(`Choose a scenario from ${Object.keys(scenarios).join(', ')}`);
}
assertAtRoot();
// where this branch left the base, so that what the base gained since is not counted against it
const base = git('merge-base', 'HEAD', values.base ?? DEFAULT_BASE);
const revision = {
  base,
  head: git('rev-parse', 'HEAD'),
  dirty: Boolean(git('status', '--porcelain')),
};
console.log(revision);
const output = `${RESULTS_DIR}/${Date.now()}`;
mkdirSync(output, { recursive: true });
console.log(output);

/** Runs a journey `count` times on both builds, and scores the pairs. */
async function batch(
  browser: Browser,
  origins: { base: string; candidate: string },
  id: string,
  scenario: Scenario,
  save: Readonly<Record<string, string>>,
) {
  const samples = await inTurn(
    Array.from({ length: count }, (_, index) => index),
    async (index): Promise<Pair> => {
      console.log(`${id} pair ${index + 1}/${count}`);
      const run = (side: keyof typeof origins) => runTrial(browser, origins[side], scenario, save);
      // Back to back, and the other one first every second time: whatever makes the second
      // run of a pair faster or slower then helps each build as often.
      const pair =
        index % 2 === 0
          ? { base: await run('base'), candidate: await run('candidate') }
          : { candidate: await run('candidate'), base: await run('base') };
      if (Math.abs(pair.base.cadence / pair.candidate.cadence - 1) > CADENCE_MATCH) {
        throw new Error('Mismatched refresh rates');
      }
      return pair;
    },
  );
  return { samples, rows: compare(samples) };
}

/** One journey from start to verdict. Never throws: a journey that breaks is an outcome too. */
async function measure(
  browser: Browser,
  origins: { base: string; candidate: string },
  id: string,
  scenario: Scenario,
): Promise<Outcome> {
  const save = fixture(scenario.items);
  const fixtureHash = createHash('sha256').update(JSON.stringify(save)).digest('hex');
  const trace = values.trace ? `${output}/${id}.zip` : undefined;
  try {
    if (scenario.featureFile) {
      if (!existsSync(scenario.featureFile)) {
        throw new Error('Missing candidate feature file');
      }
      // the base has no such screen: nothing to compare with, so the candidate alone is timed
      if (!git('ls-tree', base, '--', scenario.featureFile)) {
        const sample = await runTrial(browser, origins.candidate, scenario, save, trace);
        return {
          id,
          report: { fixtureHash, sample, status: 'new coverage' },
          summary: `## ${id}\n\nNew coverage. Base lacks ${scenario.featureFile}. Candidate timings are in report.json.`,
          failed: false,
        };
      }
    }
    const first = await batch(browser, origins, id, scenario, save);
    // a warning must repeat to count: the whole journey runs once more
    const second = first.rows.some((row) => row.warning)
      ? await batch(browser, origins, id, scenario, save)
      : undefined;
    const rows = judge(first.rows, second?.rows);
    const details = rows.map(
      (row) =>
        `| ${row.phase} | ${row.metric} | ${row.base.toFixed(1)} | ${row.candidate.toFixed(1)} | ${row.delta.toFixed(1)} | ${row.status} |`,
    );
    const resources = Object.keys(first.samples[0].base.resources).map((metric) => {
      const before = median(first.samples.map((pair) => pair.base.resources[metric]));
      const after = median(first.samples.map((pair) => pair.candidate.resources[metric]));
      return `| resources | ${metric} | ${before} | ${after} | ${after - before} | info |`;
    });
    if (trace) {
      // after the scoring, so that recording it doesn't slow what is measured
      await runTrial(browser, origins.candidate, scenario, save, trace);
    }
    return {
      id,
      report: { fixtureHash, first, second, rows },
      summary: [
        `## ${id}\n`,
        `Replay with \`pnpm perf --scenario ${id} --trace --base ${base}\`\n`,
        '| Phase | Metric | Base | Candidate | Paired change | Status |',
        '| --- | --- | ---: | ---: | ---: | --- |',
        ...details,
        ...resources,
      ].join('\n'),
      failed: false,
    };
  } catch (error) {
    console.error(error);
    return {
      id,
      report: { error: String(error), fixtureHash },
      summary: `## ${id}\n\nRunner failure: ${String(error)}`,
      failed: true,
    };
  }
}

/** Writes both reports from what is done so far, so a run that dies keeps what it measured. */
function writeReports(environment: unknown, outcomes: readonly Outcome[]): void {
  const byId = Object.fromEntries(outcomes.map(({ id, report }) => [id, report]));
  writeFileSync(
    `${output}/report.json`,
    JSON.stringify({ version: 1, environment, scenarios: byId }, null, 2),
  );
  const summaries = outcomes.map(({ summary }) => summary).join('\n\n');
  writeFileSync(
    `${output}/report.md`,
    `# ${APP_NAME} performance\n\n${base} → ${revision.head} (dirty ${revision.dirty}), ${count} pairs. Timing warnings are advisory.\n\n${summaries}\n`,
  );
}

const failed = await withLock(() =>
  withBuilds(base, async (origins) => {
    const browser = await chromium.launch();
    try {
      const system = await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo');
      // what the numbers depend on: compare runs only within one machine and browser
      const environment = {
        gpu: system.gpu.devices,
        ...revision,
        os: platform(),
        release: release(),
        cpu: cpus()[0].model,
        chromium: browser.version(),
        viewport: `${VIEWPORT.width}x${VIEWPORT.height} @${DEVICE_SCALE}x`,
        count,
      };
      const outcomes = await selected.reduce<Promise<Outcome[]>>(
        async (earlier, [id, scenario]) => {
          const done = [...(await earlier), await measure(browser, origins, id, scenario)];
          console.log(done.at(-1)?.summary);
          writeReports(environment, done);
          return done;
        },
        Promise.resolve([]),
      );
      return outcomes.filter((outcome) => outcome.failed).map(({ id }) => id);
    } finally {
      await browser.close();
    }
  }),
);

console.log(`${output}/report.md`);
if (failed.length > 0) {
  console.error(`Failed journeys: ${failed.join(', ')}`);
  process.exit(1);
}

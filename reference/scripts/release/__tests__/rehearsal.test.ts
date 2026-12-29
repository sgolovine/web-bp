/**
 * The release scripts, run for real: each test gets a git repository of its own in the
 * system's temp folder (`util/scratch.ts`), set up like an app at its first release, and runs
 * `release.ts` and `check.ts` in it the way the workflows do. Nothing here touches the
 * repository these files are in.
 */
import { afterAll, describe, expect, it } from 'vitest';
import type { Release } from '../../../src/update/types.ts';
import { makeScratch, type Scratch } from './util/scratch.ts';

/** Each test starts a few processes. */
const TIMEOUT_MS = 60_000;

const scratches = new Set<Scratch>();
const scratch = async (): Promise<Scratch> => {
  const made = await makeScratch();
  scratches.add(made);
  return made;
};
afterAll(() => {
  for (const made of scratches) {
    made.remove();
  }
});

const releases = (repo: Scratch): Release[] => JSON.parse(repo.read('public/releases.json'));
const version = (repo: Scratch): string => JSON.parse(repo.read('package.json')).version;

describe.concurrent('pnpm release', { timeout: TIMEOUT_MS }, () => {
  it('makes a minor release of a "New" note, and prints only the version', async () => {
    const repo = await scratch();
    await repo.commit('feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/sort.md': '## New\n\n- Sort your items.\n\n## Fixed\n\n- The list fits.\n',
    });
    const head = await repo.git('rev-parse', 'HEAD');

    const ran = await repo.release();
    expect(ran).toMatchObject({ status: 0, stdout: '0.2.0\n' });
    expect(version(repo)).toBe('0.2.0');
    expect(releases(repo)).toEqual([
      {
        version: '0.2.0',
        date: '2026-12-22',
        notes: { new: ['Sort your items.'], improved: [], fixed: ['The list fits.'] },
      },
      expect.objectContaining({ version: '0.1.0' }),
    ]);
    const changelog = repo.read('CHANGELOG.md');
    expect(changelog).toMatch(
      /## 0\.2\.0 \(2026-12-22\)\n\n### Features\n\n- feat: sort the items \(\w+\)\n/,
    );
    expect(changelog.indexOf('## 0.2.0')).toBeLessThan(changelog.indexOf('## 0.1.0'));
    expect(changelog).not.toContain('the first version (');
    // the notes are used up, and the folder stays for the next branch
    expect(repo.list('changelog/pending')).toEqual(['.gitkeep']);
    expect(await repo.formatted('public/releases.json', 'CHANGELOG.md', 'package.json')).toBe(true);
    // the commit and the tag are the workflow's to make, not the script's
    expect(await repo.git('rev-parse', 'HEAD')).toBe(head);
    expect(await repo.git('tag')).toBe('v0.1.0');
  });

  it('makes a patch release of notes that only fix or improve', async () => {
    const repo = await scratch();
    await repo.commit('fix: fit the list', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/fit.md': '## Improved\n- Faster.\n\n## Fixed\n- The list fits.\n',
    });
    expect(await repo.release()).toMatchObject({ status: 0, stdout: '0.1.1\n' });
    expect(releases(repo)[0].notes).toEqual({
      new: [],
      improved: ['Faster.'],
      fixed: ['The list fits.'],
    });
  });

  it('makes a patch release without notes of an internal change to the app', async () => {
    const repo = await scratch();
    await repo.commit('refactor: split the list', {
      'src/app.ts': 'export const app = 1 as const;\n',
      'changelog/pending/split.md': 'Internal: a refactor of the list.\n',
    });
    expect(await repo.release()).toMatchObject({ status: 0, stdout: '0.1.1\n' });
    expect(releases(repo)[0]).toEqual({
      version: '0.1.1',
      date: '2026-12-22',
      notes: { new: [], improved: [], fixed: [] },
    });
    expect(repo.list('changelog/pending')).toEqual(['.gitkeep']);
  });

  it('makes a patch release of a push that changed the app without any notes', async () => {
    const repo = await scratch();
    await repo.commit('fix: a direct push', { 'public/favicon.svg': '<svg/>\n' });
    expect(await repo.release()).toMatchObject({ status: 0, stdout: '0.1.1\n' });
  });

  it('makes no release of a change outside the app, and writes nothing', async () => {
    const repo = await scratch();
    const packageJson = repo.read('package.json');
    await repo.commit('docs: more of the guide', {
      'docs/guide.md': '# Guide\n\nMore.\n',
      'README.md': '# Scratch\n',
      '.github/workflows/ci.yml': 'name: CI\n',
      'scripts/perf/perf.ts': 'export {};\n',
      'src/__tests__/app.test.ts': 'export {};\n',
      'src/README.md': '# Source\n',
      // a new script is not a new build
      'package.json': packageJson.replace('"build"', '"test": "vitest run",\n    "build"'),
    });
    const ran = await repo.release();
    expect(ran).toMatchObject({ status: 0, stdout: '' });
    expect(ran.stderr).toContain('nothing to release since v0.1.0');
    expect(await repo.git('status', '--porcelain')).toBe('');
  });

  it('makes a release of a new dependency', async () => {
    const repo = await scratch();
    const packageJson = repo.read('package.json');
    await repo.commit('build: add vaul', {
      'package.json': packageJson.replace('"react"', '"vaul": "^1.1.2",\n    "react"'),
    });
    expect(await repo.release()).toMatchObject({ status: 0, stdout: '0.1.1\n' });
  });

  it('puts the notes of several branches into one release', async () => {
    const repo = await scratch();
    // two branches from the same main, each merged with a merge commit
    await repo.git('switch', '--create', 'fix/fit');
    await repo.commit('fix: fit the list', {
      'src/list.ts': 'export const list = 1;\n',
      'changelog/pending/a-fit.md': '## Fixed\n- The list fits.\n',
    });
    await repo.git('switch', 'main');
    await repo.git('switch', '--create', 'feat/themes');
    await repo.commit('feat: themes', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/b-themes.md': '## New\n- Pick a theme.\n',
    });
    await repo.git('switch', 'main');
    await repo.git('merge', '--no-ff', '--message', 'Merge fix/fit', 'fix/fit');
    await repo.git('merge', '--no-ff', '--message', 'Merge feat/themes', 'feat/themes');
    expect(await repo.release()).toMatchObject({ status: 0, stdout: '0.2.0\n' });
    expect(releases(repo)[0].notes).toEqual({
      new: ['Pick a theme.'],
      improved: [],
      fixed: ['The list fits.'],
    });
    const changelog = repo.read('CHANGELOG.md');
    expect(changelog).toMatch(
      /### Features\n\n- feat: themes \(\w+\)\n\n### Fixes\n\n- fix: fit the list \(\w+\)\n/,
    );
  });

  it('makes no second release when run again, as on a rerun of the workflow', async () => {
    const repo = await scratch();
    await repo.commit('feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/sort.md': '## New\n- Sort your items.\n',
    });
    expect(await repo.releaseAsWorkflow()).toBe('0.2.0');
    const ran = await repo.release();
    expect(ran).toMatchObject({ status: 0, stdout: '' });
    expect(ran.stderr).toContain('nothing to release since v0.2.0');
    expect(await repo.git('status', '--porcelain')).toBe('');
    expect(releases(repo).map((entry) => entry.version)).toEqual(['0.2.0', '0.1.0']);
  });

  it('counts only what came after the last release', async () => {
    const repo = await scratch();
    await repo.commit('feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/sort.md': '## New\n- Sort your items.\n',
    });
    expect(await repo.releaseAsWorkflow()).toBe('0.2.0');
    await repo.commit('fix: fit the list', {
      'src/app.ts': 'export const app = 3;\n',
      'changelog/pending/fit.md': '## Fixed\n- The list fits.\n',
    });
    expect(await repo.releaseAsWorkflow()).toBe('0.2.1');
    expect(await repo.git('tag')).toBe('v0.1.0\nv0.2.0\nv0.2.1');
    const [latest] = repo.read('CHANGELOG.md').split('\n## 0.2.0')[0].split('## 0.2.1').slice(1);
    expect(latest).toContain('fix: fit the list');
    expect(latest).not.toContain('sort the items');
    expect(latest).not.toContain('chore(release)');
    expect(releases(repo)[0].notes.new).toEqual([]);
  });

  it('refuses to run over a release that was written and not committed', async () => {
    const repo = await scratch();
    await repo.commit('fix: fit the list', { 'src/app.ts': 'export const app = 2;\n' });
    expect(await repo.release()).toMatchObject({ status: 0, stdout: '0.1.1\n' });
    const ran = await repo.release();
    expect(ran).toMatchObject({ status: 1, stdout: '' });
    expect(ran.stderr).toContain('package.json is at 0.1.1 but the last release tag is v0.1.0');
    expect(releases(repo).map((entry) => entry.version)).toEqual(['0.1.1', '0.1.0']);
  });

  it('makes a major release when asked, also with nothing new', async () => {
    const repo = await scratch();
    expect(await repo.release('--major')).toMatchObject({ status: 0, stdout: '1.0.0\n' });
    expect(version(repo)).toBe('1.0.0');
  });

  it('prints the next release and writes nothing with --dry-run', async () => {
    const repo = await scratch();
    await repo.commit('feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/sort.md': '## New\n- Sort your items.\n',
    });
    const ran = await repo.release('--dry-run');
    expect(ran).toMatchObject({ status: 0, stdout: '0.2.0\n' });
    expect(ran.stderr).toContain('"new": [\n      "Sort your items."');
    expect(await repo.git('status', '--porcelain')).toBe('');
  });

  it('stops at a notes file that breaks the format, naming it', async () => {
    const repo = await scratch();
    await repo.commit('feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/sort.md': '## Added\n- Sort your items.\n',
    });
    const ran = await repo.release();
    expect(ran).toMatchObject({ status: 1, stdout: '' });
    expect(ran.stderr).toContain('changelog/pending/sort.md: expected');
    expect(await repo.git('status', '--porcelain')).toBe('');
  });

  it('says how to start when the repository has no release tag', async () => {
    const repo = await scratch();
    await repo.git('tag', '--delete', 'v0.1.0');
    const ran = await repo.release();
    expect(ran).toMatchObject({ status: 1, stdout: '' });
    expect(ran.stderr).toContain('no release tag found');
  });
});

describe.concurrent('pnpm release:check', { timeout: TIMEOUT_MS }, () => {
  it('fails a branch that changes the app without notes, and passes it with them', async () => {
    const repo = await scratch();
    await repo.git('switch', '--create', 'feat/sort');
    await repo.commit('feat: sort the items', { 'src/app.ts': 'export const app = 2;\n' });
    const without = await repo.check('main');
    expect(without.status).toBe(1);
    expect(without.stderr).toContain('changes the app but commits no notes');
    await repo.commit('docs: the notes', {
      'changelog/pending/sort.md': '## New\n- Sort your items.\n',
    });
    expect(await repo.check('main')).toMatchObject({ status: 0, stdout: 'release:check: ok\n' });
  });

  it('passes an internal note', async () => {
    const repo = await scratch();
    await repo.git('switch', '--create', 'refactor/list');
    await repo.commit('refactor: split the list', {
      'src/app.ts': 'export const app = 1 as const;\n',
      'changelog/pending/list.md': 'Internal\n',
    });
    expect((await repo.check('main')).status).toBe(0);
  });

  it('asks no notes of a branch that leaves the app alone', async () => {
    const repo = await scratch();
    await repo.git('switch', '--create', 'docs/guide');
    await repo.commit('docs: more of the guide', {
      'docs/guide.md': '# Guide\n\nMore.\n',
      'src/__tests__/app.test.ts': 'export {};\n',
    });
    expect((await repo.check('main')).status).toBe(0);
  });

  it('compares with where the branch left its base, not with the base today', async () => {
    const repo = await scratch();
    await repo.git('switch', '--create', 'docs/guide');
    await repo.commit('docs: more of the guide', { 'docs/guide.md': '# Guide\n\nMore.\n' });
    await repo.git('switch', 'main');
    await repo.commit('feat: themes', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/themes.md': '## New\n- Pick a theme.\n',
    });
    await repo.git('switch', 'docs/guide');
    expect((await repo.check('main')).status).toBe(0);
  });

  it('fails a notes file that breaks the format, naming it', async () => {
    const repo = await scratch();
    await repo.git('switch', '--create', 'feat/sort');
    await repo.commit('feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/sort.md': `## New\n- ${'Sort. '.repeat(20)}\n`,
    });
    const ran = await repo.check('main');
    expect(ran.status).toBe(1);
    expect(ran.stderr).toContain('changelog/pending/sort.md: a note is over 100 characters');
  });

  it('does not take a deleted note for a written one', async () => {
    const repo = await scratch();
    await repo.commit('docs: a note waiting on main', { 'changelog/pending/old.md': 'Internal\n' });
    await repo.git('switch', '--create', 'feat/sort');
    await repo.commit('feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/old.md': null,
    });
    expect((await repo.check('main')).status).toBe(1);
  });
});

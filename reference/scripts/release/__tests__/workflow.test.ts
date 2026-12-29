/**
 * The shell of the workflows, run for real. GitHub can't be run here, but each step's script
 * can: it is taken from the workflow file as written and run with the runner's shell in a
 * scratch repository whose `origin` is a bare repository beside it (`util/scratch.ts`). What
 * stays unproven is what only GitHub does: the triggers, the expressions and the actions.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { makeScratch, type Scratch } from './util/scratch.ts';
import { readWorkflow, scriptsOf, stepScript } from './util/workflow.ts';

const TIMEOUT_MS = 60_000;

const DEPLOY = readWorkflow('deploy.yml');
const RELEASE = stepScript(DEPLOY, 'Release');

const scratches = new Set<Scratch>();
const scratch = async (): Promise<Scratch> => {
  const made = await makeScratch({ workflow: true });
  scratches.add(made);
  return made;
};
afterAll(() => {
  for (const made of scratches) {
    made.remove();
  }
});

/** A merged pull request: its commit is on `origin/main`. */
async function merge(repo: Scratch, subject: string, files: Record<string, string>) {
  await repo.commit(subject, files);
  await repo.git('push', 'origin', 'main');
}

const originTags = async (repo: Scratch) =>
  (await repo.git('ls-remote', '--tags', 'origin'))
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => line.split('refs/tags/')[1]);
const originSubjects = (repo: Scratch) => repo.git('log', '--format=%s', 'origin/main');

describe('the workflows', () => {
  it.each(['ci.yml', 'deploy.yml'])('%s: no script holds an expression', (name) => {
    // A script reads its values from `env`. An expression inside one is pasted into the shell
    // as text, which lets a branch name or a title run as code, and it could not be run here.
    const scripts = scriptsOf(readWorkflow(name));
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      expect(script).not.toContain('${{');
    }
  });
});

describe.concurrent('the Release step', { timeout: TIMEOUT_MS }, () => {
  it('pushes the release commit and its tag, and gives the version to the next steps', async () => {
    const repo = await scratch();
    await merge(repo, 'feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/sort.md': '## New\n- Sort your items.\n',
    });
    const ran = await repo.step(RELEASE, { MAJOR: '' });
    expect(ran).toMatchObject({ status: 0, output: 'version=0.2.0\n' });
    await repo.git('fetch', 'origin');
    expect(await originSubjects(repo)).toBe(
      'chore(release): v0.2.0\nfeat: sort the items\nfeat: the first version',
    );
    expect(await originTags(repo)).toEqual(['v0.1.0', 'v0.2.0']);
    // the tag is on the release commit, which holds the version and the notes
    expect(await repo.git('rev-parse', 'origin/main')).toBe(
      await repo.git('ls-remote', 'origin', 'refs/tags/v0.2.0').then((line) => line.split('\t')[0]),
    );
    expect(await repo.git('show', 'origin/main:package.json')).toContain('"version": "0.2.0"');
    expect(await repo.git('show', '--stat', '--format=', 'origin/main')).toContain(
      'changelog/pending/sort.md',
    );
  });

  it('makes no second release on a rerun, and still lets the deploy go on', async () => {
    const repo = await scratch();
    await merge(repo, 'fix: fit the list', { 'src/app.ts': 'export const app = 2;\n' });
    expect((await repo.step(RELEASE, { MAJOR: '' })).output).toBe('version=0.1.1\n');
    const rerun = await repo.step(RELEASE, { MAJOR: '' });
    expect(rerun).toMatchObject({ status: 0, output: '' });
    expect(await originTags(repo)).toEqual(['v0.1.0', 'v0.1.1']);
    const decide = stepScript(DEPLOY, 'Decide whether to deploy');
    // what the workflow's expression gives on a rerun: no version, but a second attempt
    expect((await repo.step(decide, { DUE: 'true' })).output).toBe('due=true\n');
  });

  it('pushes nothing when the merge left the app alone', async () => {
    const repo = await scratch();
    await merge(repo, 'docs: more of the guide', { 'docs/guide.md': '# Guide\n\nMore.\n' });
    const ran = await repo.step(RELEASE, { MAJOR: '' });
    expect(ran).toMatchObject({ status: 0, output: '' });
    expect(await originSubjects(repo)).toBe('docs: more of the guide\nfeat: the first version');
    expect(await originTags(repo)).toEqual(['v0.1.0']);
  });

  it('works the release out again when main moved before the push', async () => {
    const repo = await scratch();
    await merge(repo, 'fix: fit the list', { 'src/app.ts': 'export const app = 2;\n' });
    // someone else's merge, which lands between this run's release and its push
    const other = await repo.clone('other');
    writeFileSync(join(other.dir, 'src/themes.ts'), 'export const themes = 1;\n');
    writeFileSync(join(other.dir, 'changelog/pending/themes.md'), '## New\n- Pick a theme.\n');
    await other.git('add', '--all');
    await other.git('commit', '--message', 'feat: themes');
    repo.hook(
      'pre-push',
      [
        '#!/bin/bash',
        `if [[ -e "${repo.base}/moved" ]]; then exit 0; fi`,
        `touch "${repo.base}/moved"`,
        // a hook runs with this repository's GIT_DIR set
        'unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE',
        `git -C "${other.dir}" push --quiet origin HEAD:main`,
        '',
      ].join('\n'),
    );

    const ran = await repo.step(RELEASE, { MAJOR: '' });
    // the first try made 0.1.1 of the fix alone; the one that counts has both merges
    expect(ran).toMatchObject({ status: 0, output: 'version=0.2.0\n' });
    expect(await originSubjects(repo)).toBe(
      'chore(release): v0.2.0\nfeat: themes\nfix: fit the list\nfeat: the first version',
    );
    // and the lost try left no tag behind: not there, and not here, where the push makes none
    expect(await originTags(repo)).toEqual(['v0.1.0', 'v0.2.0']);
    expect(await repo.git('tag')).toBe('v0.1.0');
  });

  it('makes a major release when the run asked for one', async () => {
    const repo = await scratch();
    const ran = await repo.step(RELEASE, { MAJOR: 'true' });
    expect(ran).toMatchObject({ status: 0, output: 'version=1.0.0\n' });
    expect(await originTags(repo)).toEqual(['v0.1.0', 'v1.0.0']);
  });

  it('fails, and pushes nothing, when a notes file breaks the format', async () => {
    const repo = await scratch();
    await merge(repo, 'feat: sort the items', {
      'src/app.ts': 'export const app = 2;\n',
      'changelog/pending/sort.md': '## Added\n- Sort your items.\n',
    });
    const ran = await repo.step(RELEASE, { MAJOR: '' });
    expect(ran.status).toBe(1);
    expect(ran.output).toBe('');
    expect(ran.stderr).toContain('changelog/pending/sort.md: expected');
    expect(await originTags(repo)).toEqual(['v0.1.0']);
  });
});

describe.concurrent('the other steps', { timeout: TIMEOUT_MS }, () => {
  it('Check the setup: names everything that is not set', async () => {
    const repo = await scratch();
    const script = stepScript(DEPLOY, 'Check the setup');
    const none = await repo.step(script, { API_TOKEN: '', ACCOUNT_ID: '', PROJECT_NAME: '' });
    expect(none.status).toBe(1);
    expect(none.stdout).toContain('::error::Not set: the secret CLOUDFLARE_API_TOKEN');
    expect(none.stdout).toContain('::error::Not set: the secret CLOUDFLARE_ACCOUNT_ID');
    expect(none.stdout).toContain('::error::Not set: the variable CLOUDFLARE_PROJECT_NAME');
    const one = await repo.step(script, { API_TOKEN: 'a', ACCOUNT_ID: 'b', PROJECT_NAME: '' });
    expect(one.status).toBe(1);
    expect(one.stdout).not.toContain('CLOUDFLARE_API_TOKEN');
    const all = await repo.step(script, { API_TOKEN: 'a', ACCOUNT_ID: 'b', PROJECT_NAME: 'c' });
    expect(all).toMatchObject({ status: 0, stdout: '' });
  });

  it('Decide whether to deploy: passes the answer on, and says why not', async () => {
    const repo = await scratch();
    const script = stepScript(DEPLOY, 'Decide whether to deploy');
    const due = await repo.step(script, { DUE: 'true' });
    expect(due).toMatchObject({ status: 0, output: 'due=true\n', stdout: '' });
    const not = await repo.step(script, { DUE: 'false' });
    expect(not).toMatchObject({ status: 0, output: 'due=false\n' });
    expect(not.stdout).toContain('::notice::No release, so no deploy.');
  });

  it('Prepare the site: adds the headers, and refuses a 404 page', async () => {
    const repo = await scratch();
    const script = stepScript(DEPLOY, 'Prepare the site');
    mkdirSync(join(repo.dir, 'dist/client'), { recursive: true });
    writeFileSync(join(repo.dir, 'dist/client/index.html'), '<!doctype html>\n');
    expect((await repo.step(script)).status).toBe(0);
    expect(repo.read('dist/client/_headers')).toBe(repo.read('infra/pages/_headers'));
    writeFileSync(join(repo.dir, 'dist/client/404.html'), '<!doctype html>\n');
    const refused = await repo.step(script);
    expect(refused.status).toBe(1);
    expect(refused.stdout).toContain('::error::dist/client/404.html exists');
    expect(existsSync(join(repo.dir, 'dist/client/404.html'))).toBe(true);
  });
});

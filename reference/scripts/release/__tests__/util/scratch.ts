import { execFile } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

/** The app's own folder: where the scripts under test and their tools are. */
const ROOT = resolve(import.meta.dirname, '../../../..');

/** What a command printed and how it ended. */
export interface Ran {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

/** A git repository of its own in the system's temp folder, set up like an app at its first release. */
export interface Scratch {
  /** The checkout. */
  readonly dir: string;
  /** The folder around it, for what must not show up in `git status`. */
  readonly base: string;
  git(...args: string[]): Promise<string>;
  /** Writes the files, a path each (`null` deletes one), and commits them all. */
  commit(subject: string, files: Readonly<Record<string, string | null>>): Promise<void>;
  /** `pnpm release`, as the deploy workflow runs it. */
  release(...flags: string[]): Promise<Ran>;
  /** `pnpm release:check --base <base>`. */
  check(base: string): Promise<Ran>;
  /** The release step of the deploy workflow: release, then commit and tag when one was made. */
  releaseAsWorkflow(...flags: string[]): Promise<string>;
  read(path: string): string;
  list(path: string): string[];
  /** Whether Biome would change any of the files: CI checks what the workflow commits. */
  formatted(...paths: string[]): Promise<boolean>;
  /**
   * Runs the script of a workflow step the way GitHub's runner does, with `environment` added.
   * `output` is what the step wrote to `$GITHUB_OUTPUT`.
   */
  step(
    script: string,
    environment?: Readonly<Record<string, string>>,
  ): Promise<Ran & { output: string }>;
  /** Makes `.git/hooks/<name>` of this repository. */
  hook(name: string, script: string): void;
  /** A second clone of `origin`, for what someone else pushes. Needs `origin: true`. */
  clone(name: string): Promise<{ dir: string; git(...args: string[]): Promise<string> }>;
  remove(): void;
}

const FIRST_VERSION = '0.1.0';
const DAY = '2026-12-22';

const PACKAGE = {
  name: 'scratch',
  private: true,
  version: FIRST_VERSION,
  type: 'module',
  scripts: { build: 'vite build' },
  dependencies: { react: '^19.0.0' },
  devDependencies: { vite: '^8.0.0' },
};

const FIRST_FILES: Readonly<Record<string, string>> = {
  '.gitignore': 'node_modules\n',
  'package.json': `${JSON.stringify(PACKAGE, null, 2)}\n`,
  'CHANGELOG.md': `# Changelog\n\nThe technical changelog.\n\n## ${FIRST_VERSION} (${DAY})\n\nThe first version.\n`,
  'public/releases.json': `${JSON.stringify(
    [{ version: FIRST_VERSION, date: DAY, notes: { new: [], improved: [], fixed: [] } }],
    null,
    2,
  )}\n`,
  'changelog/pending/.gitkeep': '',
  'src/app.ts': 'export const app = 1;\n',
  'docs/guide.md': '# Guide\n',
};

/**
 * Makes the repository: an app at version 0.1.0, committed on `main` and tagged `v0.1.0`.
 *
 * Every git command runs inside it and can't reach another repository: the ceiling stops git
 * from looking above the scratch folder, and none of the caller's git settings apply (no
 * hooks, no signing, no `GIT_DIR` from a hook this test may be running under).
 */
export async function makeScratch(
  options: {
    /**
     * As the deploy workflow finds it: the release scripts and the headers file are in the
     * repository, and `main` with its tag is pushed to `origin`, a bare repository beside it.
     */
    workflow?: boolean;
  } = {},
): Promise<Scratch> {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'starter-release-')));
  const dir = join(base, 'repo');
  mkdirSync(dir);
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
  );
  const env = {
    ...inherited,
    GIT_CEILING_DIRECTORIES: base,
    GIT_CONFIG_GLOBAL: devNull,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Rehearsal',
    GIT_AUTHOR_EMAIL: 'rehearsal@example.invalid',
    GIT_COMMITTER_NAME: 'Rehearsal',
    GIT_COMMITTER_EMAIL: 'rehearsal@example.invalid',
    // one day for every commit, so the release's date is known
    GIT_AUTHOR_DATE: `${DAY}T12:00:00+00:00`,
    GIT_COMMITTER_DATE: `${DAY}T12:00:00+00:00`,
  };
  // Not the Sync calls: the tests run side by side, and a waiting process must not hold the
  // others up.
  const run = (
    command: string,
    args: readonly string[],
    cwd = dir,
    environment: Readonly<Record<string, string>> = {},
  ): Promise<Ran> =>
    new Promise((resolve) => {
      const all = { cwd, env: { ...env, ...environment }, encoding: 'utf8' as const };
      execFile(command, args, all, (error, stdout, stderr) => {
        const status = typeof error?.code === 'number' ? error.code : null;
        resolve({ status: error ? status : 0, stdout, stderr });
      });
    });
  const gitIn =
    (cwd: string) =>
    async (...args: string[]): Promise<string> => {
      const { status, stdout, stderr } = await run('git', args, cwd);
      if (status !== 0) {
        throw new Error(`git ${args.join(' ')}: ${stderr}`);
      }
      return stdout.trimEnd();
    };
  const git = gitIn(dir);
  const write = (files: Readonly<Record<string, string | null>>) => {
    for (const [path, text] of Object.entries(files)) {
      if (text === null) {
        rmSync(join(dir, path));
      } else {
        mkdirSync(dirname(join(dir, path)), { recursive: true });
        writeFileSync(join(dir, path), text);
      }
    }
  };
  const commit: Scratch['commit'] = async (subject, files) => {
    write(files);
    await git('add', '--all');
    await git('commit', '--message', subject);
  };
  const script = (name: string, flags: readonly string[]) =>
    run(join(ROOT, 'node_modules/.bin/tsx'), [join(ROOT, 'scripts/release', name), ...flags]);
  const release: Scratch['release'] = (...flags) => script('release.ts', flags);

  await git('init', '--initial-branch', 'main');
  // the proof that what follows happens here and nowhere else
  if (realpathSync(await git('rev-parse', '--show-toplevel')) !== dir) {
    throw new Error('the scratch repository is not where git works');
  }
  // the real formatter with the real settings, as the release script calls it
  cpSync(join(ROOT, 'biome.json'), join(dir, 'biome.json'));
  cpSync(join(ROOT, 'biome-plugins'), join(dir, 'biome-plugins'), { recursive: true });
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
  if (options.workflow) {
    // what the workflow's steps run and read, at the paths they name
    for (const path of ['scripts/release', 'src/update', 'infra/pages']) {
      cpSync(join(ROOT, path), join(dir, path), {
        recursive: true,
        filter: (source) => !source.includes('__tests__'),
      });
    }
  }
  await commit('feat: the first version', FIRST_FILES);
  await git('tag', `v${FIRST_VERSION}`);
  const origin = join(base, 'origin.git');
  if (options.workflow) {
    await gitIn(base)('init', '--bare', '--initial-branch', 'main', origin);
    await git('remote', 'add', 'origin', origin);
    await git('push', '--set-upstream', 'origin', 'main', `v${FIRST_VERSION}`);
  }

  return {
    dir,
    base,
    git,
    commit,
    release,
    check: (base) => script('check.ts', ['--base', base]),
    releaseAsWorkflow: async (...flags) => {
      const version = (await release(...flags)).stdout.trim();
      if (version) {
        await git(
          'add',
          '--all',
          'changelog',
          'CHANGELOG.md',
          'package.json',
          'public/releases.json',
        );
        await git('commit', '--message', `chore(release): v${version}`);
        await git('tag', `v${version}`);
      }
      return version;
    },
    read: (path) => readFileSync(join(dir, path), 'utf8'),
    list: (path) => readdirSync(join(dir, path)).toSorted(),
    formatted: async (...paths) =>
      (await run('node_modules/.bin/biome', ['format', ...paths])).status === 0,
    step: async (script, environment = {}) => {
      // beside the checkout, not in it: the steps commit what they find changed
      const file = join(base, 'step.sh');
      const output = join(base, 'github-output.txt');
      writeFileSync(file, script);
      writeFileSync(output, '');
      // GitHub's default shell for a `run` step on Linux
      const ran = await run('bash', ['--noprofile', '--norc', '-eo', 'pipefail', file], dir, {
        ...environment,
        GITHUB_OUTPUT: output,
      });
      return { ...ran, output: readFileSync(output, 'utf8') };
    },
    hook: (name, script) => {
      const file = join(dir, '.git/hooks', name);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, script);
      chmodSync(file, 0o755);
    },
    clone: async (name) => {
      const other = join(base, name);
      await gitIn(base)('clone', origin, other);
      return { dir: other, git: gitIn(other) };
    },
    remove: () => {
      // the link first, so that nothing ever follows it into the app's own packages
      unlinkSync(join(dir, 'node_modules'));
      rmSync(base, { recursive: true, force: true });
    },
  };
}

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReleaseNotes } from '../../src/update/types.ts';
import { PACKAGE_FILE, PENDING_DIR, RELEASE_TAGS } from './const.ts';
import { changesApp, parseNotes } from './util.ts';

/** Runs git in the current folder and returns what it printed, without the last line break. */
export function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trimEnd();
}

/**
 * The tag of the last release: the newest `v<number>` tag that HEAD descends from. A repository
 * needs one before its first release, on the commit whose package.json has that version, and a
 * clone needs its tags (`fetch-depth: 0` in the workflows).
 */
export function lastReleaseTag(): string {
  try {
    return git('describe', '--tags', '--abbrev=0', '--match', RELEASE_TAGS);
  } catch {
    throw new Error(
      'no release tag found: tag the first version (git tag v0.1.0) and fetch tags, see changelog/README.md',
    );
  }
}

/** The files that differ between two commits. A rename counts as both names. */
export function changedFiles(from: string, to: string, ...options: string[]): string[] {
  return git('diff', '--name-only', '--no-renames', ...options, from, to)
    .split('\n')
    .filter((path) => path !== '');
}

/** Whether the deployed site can differ between two commits. */
export function appChanged(from: string, to: string): boolean {
  return changesApp(
    changedFiles(from, to),
    git('show', `${from}:${PACKAGE_FILE}`),
    git('show', `${to}:${PACKAGE_FILE}`),
  );
}

/** Every notes file waiting for a release, by name. Throws when one breaks the format. */
export function readPending(): { path: string; notes: ReleaseNotes }[] {
  if (!existsSync(PENDING_DIR)) {
    return [];
  }
  return readdirSync(PENDING_DIR)
    .filter((name) => name.endsWith('.md'))
    .toSorted()
    .map((name) => join(PENDING_DIR, name))
    .map((path) => ({ path, notes: parseNotes(path, readFileSync(path, 'utf8')) }));
}

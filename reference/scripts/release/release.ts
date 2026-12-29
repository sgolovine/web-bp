/**
 * Turns what was merged since the last release into the next one:
 *
 *   pnpm release [--major] [--dry-run]
 *
 * It works out the version, moves the notes in changelog/pending into public/releases.json
 * (what users read), adds the commits to CHANGELOG.md and sets the version in package.json.
 * Only the version goes to stdout, or nothing when no release is due: the deploy workflow reads
 * it from there, then commits, tags and pushes. This script itself never commits or tags. See
 * changelog/README.md.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import type { Release } from '../../src/update/types.ts';
import { mergeNotes } from '../../src/update/util.ts';
import { CHANGELOG_FILE, PACKAGE_FILE, RELEASES_FILE } from './const.ts';
import { appChanged, git, lastReleaseTag, readPending } from './repo.ts';
import {
  addSection,
  bumpFor,
  changelogSection,
  nextVersion,
  parseCommits,
  setVersion,
  versionOf,
} from './util.ts';

const { values } = parseArgs({
  options: {
    major: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
  },
});

function release(): void {
  const tag = lastReleaseTag();
  const packageJson = readFileSync(PACKAGE_FILE, 'utf8');
  // The two agree after every release, since one commit carries both. When they don't, a
  // release was written here and not committed, or the version was set by hand: running on
  // would count the same changes twice.
  if (versionOf(packageJson) !== tag.slice(1)) {
    throw new Error(
      `${PACKAGE_FILE} is at ${versionOf(packageJson)} but the last release tag is ${tag}: undo the uncommitted release, or tag the commit that made that version`,
    );
  }
  const pending = readPending();
  const notes = mergeNotes(pending.map((file) => file.notes));
  const bump = bumpFor({ major: values.major, notes, appChanged: appChanged(tag, 'HEAD') });
  if (!bump) {
    console.error(`release: nothing to release since ${tag}`);
    return;
  }

  const version = nextVersion(tag.slice(1), bump);
  // the commit's date, so a rerun on the same commit writes the same files
  const date = git('log', '-1', '--format=%cs');
  const commits = parseCommits(git('log', '--no-merges', '--format=%h%x09%s', `${tag}..HEAD`));
  const section = changelogSection(version, date, commits);
  const entry: Release = { version, date, notes };
  if (values['dry-run']) {
    console.error(`${section}\n${JSON.stringify(entry, null, 2)}`);
    console.log(version);
    return;
  }

  const releases: Release[] = JSON.parse(readFileSync(RELEASES_FILE, 'utf8'));
  writeFileSync(RELEASES_FILE, JSON.stringify([entry, ...releases], null, 2));
  writeFileSync(CHANGELOG_FILE, addSection(readFileSync(CHANGELOG_FILE, 'utf8'), section));
  // CI checks the format of what the workflow commits. Biome is run as a file, not through
  // pnpm, and its stdout is dropped: stdout is for the version alone.
  execFileSync('node_modules/.bin/biome', ['format', '--write', RELEASES_FILE, CHANGELOG_FILE], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  writeFileSync(PACKAGE_FILE, setVersion(packageJson, version));
  // only the notes: .gitkeep stays, so the folder is there for the next branch
  for (const { path } of pending) {
    rmSync(path);
  }
  console.log(version);
}

try {
  release();
} catch (error) {
  console.error(`release: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}

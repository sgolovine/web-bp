import { NO_NOTES, NOTE_KINDS } from '../../src/update/const.ts';
import type { NoteKind, ReleaseNotes } from '../../src/update/types.ts';
import {
  APP_PATHS,
  COMMIT_SECTIONS,
  INTERNAL_NOTE,
  LOCKFILE,
  MAX_NOTE_LENGTH,
  MAX_NOTES_PER_FILE,
  OTHER_HEADING,
  RELEASE_COMMIT,
  RELEASES_FILE,
} from './const.ts';
import type { Bump, Commit } from './types.ts';

/** Reads one notes file from changelog/pending. Throws, naming the file, when it breaks the format. */
export function parseNotes(name: string, text: string): ReleaseNotes {
  const lines = text
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line !== '');
  if (lines.length === 1 && INTERNAL_NOTE.test(lines[0])) {
    return NO_NOTES;
  }

  const { notes } = lines.reduce<{ kind?: NoteKind; notes: ReleaseNotes }>(
    (state, line) => {
      const heading = NOTE_KINDS.find((entry) => line === `## ${entry.heading}`);
      if (heading) {
        return { notes: state.notes, kind: heading.kind };
      }
      const note = /^- (.+)$/.exec(line)?.[1].trim();
      if (!note || !state.kind) {
        throw new Error(
          `${name}: expected "Internal", or one-line "- " notes under ## New, ## Improved or ## Fixed; got "${line}"`,
        );
      }
      if (note.length > MAX_NOTE_LENGTH) {
        throw new Error(`${name}: a note is over ${MAX_NOTE_LENGTH} characters: "${note}"`);
      }
      return {
        kind: state.kind,
        notes: { ...state.notes, [state.kind]: [...state.notes[state.kind], note] },
      };
    },
    { notes: NO_NOTES },
  );

  const count = NOTE_KINDS.reduce((total, { kind }) => total + notes[kind].length, 0);
  if (count === 0) {
    throw new Error(`${name}: no notes; write "Internal" if users won't notice`);
  }
  if (count > MAX_NOTES_PER_FILE) {
    throw new Error(`${name}: ${count} notes; keep the ${MAX_NOTES_PER_FILE} that matter most`);
  }
  return notes;
}

/**
 * Whether a changed file can change the deployed site. The releases file is the release's own
 * output, and tests and Markdown never reach the build, wherever they sit.
 */
export function isAppFile(path: string): boolean {
  if (path === RELEASES_FILE || path.includes('__tests__/') || path.endsWith('.md')) {
    return false;
  }
  return APP_PATHS.some((entry) => (entry.endsWith('/') ? path.startsWith(entry) : path === entry));
}

/** The parts of a package.json that can change the build: what is installed, and the script. */
function buildInputsOf(packageJson: string): string {
  const { dependencies, devDependencies, scripts } = JSON.parse(packageJson);
  return JSON.stringify([dependencies, devDependencies, scripts?.build]);
}

/**
 * Whether the changed files, with package.json before and after, can change the deployed site.
 * Of package.json the dependencies and the `build` script count: another script or the version
 * itself is no release. The lockfile always counts, since it decides what is installed.
 */
export function changesApp(
  paths: readonly string[],
  packageBefore: string,
  packageAfter: string,
): boolean {
  return (
    paths.some(isAppFile) ||
    buildInputsOf(packageBefore) !== buildInputsOf(packageAfter) ||
    paths.includes(LOCKFILE)
  );
}

/** The version bump that is due, or null when nothing needs a release. */
export function bumpFor(change: {
  major: boolean;
  notes: ReleaseNotes;
  appChanged: boolean;
}): Bump | null {
  const { major, notes, appChanged } = change;
  if (major) {
    return 'major';
  }
  if (notes.new.length > 0) {
    return 'minor';
  }
  return appChanged || notes.improved.length > 0 || notes.fixed.length > 0 ? 'patch' : null;
}

export function nextVersion(version: string, bump: Bump): string {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) {
    throw new Error(`Not a version: ${version}`);
  }
  const [major, minor, patch] = match.slice(1).map(Number);
  if (bump === 'major') {
    return `${major + 1}.0.0`;
  }
  if (bump === 'minor') {
    return `${major}.${minor + 1}.0`;
  }
  return `${major}.${minor}.${patch + 1}`;
}

/** Reads `git log --format=%h%x09%s`, leaving out earlier release commits. */
export function parseCommits(log: string): Commit[] {
  return log
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => {
      const [hash, ...subject] = line.split('\t');
      return { hash, subject: subject.join('\t') };
    })
    .filter(({ subject }) => !RELEASE_COMMIT.test(subject));
}

function headingOf({ subject }: Commit): string {
  const type = /^(\w+)(\([^)]*\))?!?: /.exec(subject)?.[1].toLowerCase();
  return (
    COMMIT_SECTIONS.find(({ types }) => type !== undefined && types.includes(type))?.heading ??
    OTHER_HEADING
  );
}

/** One release of the technical changelog: its commits, grouped by type. */
export function changelogSection(
  version: string,
  date: string,
  commits: readonly Commit[],
): string {
  const groups = [...COMMIT_SECTIONS.map(({ heading }) => heading), OTHER_HEADING]
    .map((heading) => ({
      heading,
      lines: commits
        .filter((commit) => headingOf(commit) === heading)
        .map(({ hash, subject }) => `- ${subject} (${hash})`),
    }))
    .filter(({ lines }) => lines.length > 0)
    .map(({ heading, lines }) => `### ${heading}\n\n${lines.join('\n')}\n`);
  return [`## ${version} (${date})\n`, ...groups].join('\n');
}

/** Puts a release above the earlier ones, below the changelog's introduction. */
export function addSection(changelog: string, section: string): string {
  const index = changelog.indexOf('\n## ');
  if (index < 0) {
    return `${changelog.trimEnd()}\n\n${section}`;
  }
  return `${changelog.slice(0, index + 1)}${section}\n${changelog.slice(index + 1)}`;
}

/** The version in package.json's text. */
export function versionOf(packageJson: string): string {
  return JSON.parse(packageJson).version;
}

/**
 * Sets the version in package.json's text and leaves the rest alone, key order and all. It
 * finds the line as Biome formats it, and throws when the file is written another way: a
 * release that left the old version in place would be tagged with a version the app does not
 * show.
 */
export function setVersion(packageJson: string, version: string): string {
  const next = packageJson.replace(
    /^( {2}"version": ")[^"]*"/m,
    (_, before) => `${before}${version}"`,
  );
  if (versionOf(next) !== version) {
    throw new Error(`package.json has no line \`  "version": "…"\` to set to ${version}.`);
  }
  return next;
}

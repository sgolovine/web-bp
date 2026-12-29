import { NOTE_KINDS, QUIET_MS } from './const';
import type { Moment, Release, ReleaseNotes, UpdateNews } from './types';

/** All the notes together, kind by kind, in the order given. */
export function mergeNotes(all: readonly ReleaseNotes[]): ReleaseNotes {
  return {
    new: all.flatMap((notes) => notes.new),
    improved: all.flatMap((notes) => notes.improved),
    fixed: all.flatMap((notes) => notes.fixed),
  };
}

export function hasNotes(notes: ReleaseNotes): boolean {
  return NOTE_KINDS.some(({ kind }) => notes[kind].length > 0);
}

/**
 * Above 0 when `left` is the later version, below 0 when `right` is. By number: 0.10.0 is after
 * 0.9.5.
 */
export function compareVersions(left: string, right: string): number {
  const others = right.split('.').map(Number);
  const differences = left.split('.').map((part, index) => Number(part) - others[index]);
  return differences.find((difference) => difference !== 0) ?? 0;
}

function isRelease(value: unknown): value is Release {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { version, notes } = value as Partial<Release>;
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
    return false;
  }
  if (typeof notes !== 'object' || notes === null) {
    return false;
  }
  return NOTE_KINDS.every(
    ({ kind }) =>
      Array.isArray(notes[kind]) && notes[kind].every((note: unknown) => typeof note === 'string'),
  );
}

/**
 * The releases file, checked entry by entry; `null` when it is not the file it should be. A
 * host that has no such file answers with the app's page instead, and one bad entry is reason
 * enough to show no notes at all: the update is still offered.
 */
function releasesIn(file: unknown): readonly Release[] | null {
  return Array.isArray(file) && file.every(isRelease) ? file : null;
}

/**
 * What a user on `current` gets from the update: the newest version, up to `latest` when given,
 * and the notes of every release they skipped, newest first. `null` when `releases` is not the
 * file it should be or holds nothing newer.
 */
export function newsSince(releases: unknown, current: string, latest?: string): UpdateNews | null {
  const newer = (releasesIn(releases) ?? [])
    .filter(({ version }) => compareVersions(version, current) > 0)
    .filter(({ version }) => !latest || compareVersions(version, latest) <= 0)
    .toSorted((left, right) => compareVersions(right.version, left.version));
  if (newer.length === 0) {
    return null;
  }
  return { version: newer[0].version, notes: mergeNotes(newer.map(({ notes }) => notes)) };
}

/** The notes of `version` alone. `null` when `releases` is not the file it should be or lacks it. */
export function newsOf(releases: unknown, version: string): UpdateNews | null {
  const release = releasesIn(releases)?.find((entry) => entry.version === version);
  return release ? { version, notes: release.notes } : null;
}

/** Whether the sheet can open now without getting in the user's way. */
export function isQuiet({ now, lastInput, snoozedUntil, visible, busy }: Moment): boolean {
  return visible && !busy && now >= snoozedUntil && now - lastInput >= QUIET_MS;
}

/** The start of the user's next day, which "Later" waits for. */
export function nextDay(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
}

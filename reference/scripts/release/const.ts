export const PENDING_DIR = 'changelog/pending';
export const CHANGELOG_FILE = 'CHANGELOG.md';
export const RELEASES_FILE = 'public/releases.json';
export const PACKAGE_FILE = 'package.json';
export const LOCKFILE = 'pnpm-lock.yaml';

/** The whole file of a change users won't notice, with an optional reason after a colon. */
export const INTERNAL_NOTE = /^Internal(:.*)?$/;

/** A note is one line of the update sheet on a phone. */
export const MAX_NOTE_LENGTH = 100;
/** More than this and nobody reads them: a branch keeps the ones that matter most. */
export const MAX_NOTES_PER_FILE = 5;

/** The tags that are releases: `v` and a number. The newest one reachable is the last version. */
export const RELEASE_TAGS = 'v[0-9]*';

/** The subject the deploy workflow gives its release commits. */
export const RELEASE_COMMIT = /^chore\(release\): v/;

/**
 * What ends up in the deployed site: a change here is a release, and a change anywhere else is
 * not. A path that ends in `/` is a folder. package.json and the lockfile have rules of their
 * own (`changesApp`). Add a path when the build starts reading a new one.
 */
export const APP_PATHS: readonly string[] = [
  'src/',
  'public/',
  'infra/pages/',
  'scripts/build-sw/',
  'vite.config.ts',
  // Vite reads it: the `@/` alias (`resolve.tsconfigPaths`) and the options that shape the output
  'tsconfig.json',
];

/** The sections of the technical changelog, by Conventional Commit type. */
export const COMMIT_SECTIONS: readonly {
  readonly heading: string;
  readonly types: readonly string[];
}[] = [
  { heading: 'Features', types: ['feat'] },
  { heading: 'Fixes', types: ['fix', 'revert'] },
  { heading: 'Performance', types: ['perf'] },
  { heading: 'Refactoring', types: ['refactor'] },
  { heading: 'Documentation', types: ['docs'] },
  { heading: 'Tests', types: ['test'] },
  { heading: 'Build and CI', types: ['build', 'ci'] },
  { heading: 'Chores', types: ['chore', 'style'] },
];

/** Where commits without a known type go. */
export const OTHER_HEADING = 'Other';

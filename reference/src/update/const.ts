import type { NoteKind, ReleaseNotes } from './types';

/**
 * Every kind of note with its heading, in the order they are shown. The headings are what a
 * notes file in changelog/pending is written with, so scripts/release reads them from here.
 */
export const NOTE_KINDS: readonly { readonly kind: NoteKind; readonly heading: string }[] = [
  { kind: 'new', heading: 'New' },
  { kind: 'improved', heading: 'Improved' },
  { kind: 'fixed', heading: 'Fixed' },
];

export const NO_NOTES: ReleaseNotes = { new: [], improved: [], fixed: [] };

/**
 * The version this build is: package.json's, put in by `define` in vite.config.ts. The release
 * script sets it in the commit that adds the same version to public/releases.json, so the two
 * always agree. `env` is missing where Vite isn't (the scripts, which run this file in Node).
 */
export const APP_VERSION: string = import.meta.env?.VITE_APP_VERSION ?? '0.0.0';

/** The releases with their user notes. The service worker leaves it out, so it comes fresh. */
export const RELEASES_URL = '/releases.json';

/** How long to wait for the notes before offering the update without them. */
export const NEWS_TIMEOUT_MS = 5000;

/** How long the user must have left the screen alone before the sheet opens. */
export const QUIET_MS = 2000;

/** How often to look for a quiet moment while an update waits. */
export const QUIET_CHECK_MS = 1000;

/**
 * Anything open over the page: a drawer, a dialog, a confirmation, a menu, an open select. The
 * sheet never opens on top of one. It would be in the way, and it would not work: a sheet
 * mounted at the root is inert under a modal dialog.
 */
export const OPEN_LAYERS =
  'dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';

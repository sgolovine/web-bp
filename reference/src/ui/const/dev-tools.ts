import { NO_NOTES } from '../../update/const';
import type { UpdateNews } from '../../update/types';

/** How many sample items the dev tools add in one tap: a screenful, and a list long enough to measure. */
export const SEED_COUNTS = [12, 100, 500];

/** How the dev tools work, behind their info button. English for good: only the owner reads them. */
export const DEV_TOOLS_RULES: readonly string[] = [
  'They change your own save, and there is no undo.',
  'Turn them off under Info in the Menu.',
];

/** How long the update sheet's preview stays on "Updating…" before it closes: time to look at it. */
export const PREVIEW_UPDATING_MS = 1500;

/** The update sheet's states, for its preview: every one a user can meet. */
export const UPDATE_PREVIEWS: readonly {
  label: string;
  /** The version the sheet says the user has, or had. */
  current: string;
  news: UpdateNews | null;
  /** The update is already in, so there is nothing to accept. */
  installed?: boolean;
}[] = [
  {
    label: 'With notes',
    current: '0.4.2',
    news: {
      version: '0.6.0',
      notes: {
        new: [
          'Sort your items by name or by date.',
          'Pick a color theme under Appearance in the Menu.',
        ],
        improved: ['A new item has a screen of its own.'],
        fixed: ['The list now fills the screen on desktop.'],
      },
    },
  },
  // long enough to scroll on a phone: the head and the buttons must stay put
  {
    label: 'Many notes',
    current: '0.2.0',
    news: {
      version: '0.6.0',
      notes: {
        new: Array.from({ length: 6 }, (_, index) => `Something new, number ${index + 1}.`),
        improved: Array.from(
          { length: 6 },
          (_, index) =>
            `Something that works better than before, with a note long enough to wrap, number ${index + 1}.`,
        ),
        fixed: Array.from({ length: 6 }, (_, index) => `Something fixed, number ${index + 1}.`),
      },
    },
  },
  { label: 'No notes', current: '0.4.2', news: { version: '0.4.3', notes: NO_NOTES } },
  { label: 'Not loaded', current: '0.4.2', news: null },
  {
    label: 'Already updated',
    current: '0.4.2',
    installed: true,
    news: {
      version: '0.6.0',
      notes: { ...NO_NOTES, fixed: ['The list now fills the screen on desktop.'] },
    },
  },
  {
    label: "What's new",
    current: '0.6.0',
    installed: true,
    news: {
      version: '0.6.0',
      notes: {
        ...NO_NOTES,
        new: ['Sort your items by name or by date.'],
        fixed: ['The list now fills the screen on desktop.'],
      },
    },
  },
];

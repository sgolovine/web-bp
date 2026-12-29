/** One saved item. */
export interface Item {
  /** Unique on this device. */
  readonly id: string;
  readonly name: string;
  /** Free text, may be empty. */
  readonly note: string;
  readonly done: boolean;
  /** An ISO date. */
  readonly createdAt: string;
}

/** What the New item screen collects. */
export interface ItemDraft {
  readonly name: string;
  readonly note: string;
}

/** The order of the list. */
export type ItemSort = 'newest' | 'name';

/** Which items the list shows. */
export type ItemFilter = 'all' | 'open' | 'done';

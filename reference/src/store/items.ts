/**
 * The items, persisted in localStorage, newest first. Same pattern as `settings.ts`: a change
 * takes the current list, saves the next and returns it.
 */
import { MAX_ITEMS, MAX_NAME_LENGTH, MAX_NOTE_LENGTH } from './const/items';
import { ITEMS_KEY } from './const/storage-keys';
import type { Item, ItemDraft, ItemFilter, ItemSort } from './types/items';
import { isDate, isRecord } from './util/guards';
import { readJson, writeJson } from './util/storage';

/** One saved item, or `null` when it can't be repaired: no id or no name. */
function repairItem(raw: unknown): Item | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.name !== 'string') {
    return null;
  }
  const name = raw.name.trim().slice(0, MAX_NAME_LENGTH);
  if (raw.id === '' || name === '') {
    return null;
  }
  return {
    id: raw.id,
    name,
    note: typeof raw.note === 'string' ? raw.note.slice(0, MAX_NOTE_LENGTH) : '',
    done: raw.done === true,
    createdAt: isDate(raw.createdAt) ? raw.createdAt : new Date(0).toISOString(),
  };
}

/** Load the saved items. Drops what can't be repaired and a second item with a used id. Never throws. */
export function loadItems(): readonly Item[] {
  const raw = readJson(ITEMS_KEY);
  const saved = isRecord(raw) && Array.isArray(raw.items) ? raw.items : [];
  const seen = new Set<string>();
  return saved
    .map(repairItem)
    .filter((item): item is Item => {
      if (item === null || seen.has(item.id)) {
        return false;
      }
      seen.add(item.id);
      return true;
    })
    .slice(0, MAX_ITEMS);
}

function saveItems(items: readonly Item[]): readonly Item[] {
  writeJson(ITEMS_KEY, { v: 1, items });
  return items;
}

/** Whether `draft` can be saved: it has a name. */
export const canSave = (draft: ItemDraft): boolean => draft.name.trim() !== '';

/**
 * Add an item at the top, and save. The oldest fall off past `MAX_ITEMS`. `id` and `now` are
 * parameters so that a test can fix them.
 */
export function addItem(
  items: readonly Item[],
  draft: ItemDraft,
  id: string = crypto.randomUUID(),
  now: Date = new Date(),
): readonly Item[] {
  const item: Item = {
    id,
    name: draft.name.trim().slice(0, MAX_NAME_LENGTH),
    note: draft.note.trim().slice(0, MAX_NOTE_LENGTH),
    done: false,
    createdAt: now.toISOString(),
  };
  return saveItems([item, ...items].slice(0, MAX_ITEMS));
}

/** Mark the item `id` done or not done, and save. */
export function setDone(items: readonly Item[], id: string, done: boolean): readonly Item[] {
  return saveItems(items.map((item) => (item.id === id ? { ...item, done } : item)));
}

/** Delete the item `id`, and save. */
export function removeItem(items: readonly Item[], id: string): readonly Item[] {
  return saveItems(items.filter((item) => item.id !== id));
}

/** Delete every done item, and save. */
export function removeDone(items: readonly Item[]): readonly Item[] {
  return saveItems(items.filter((item) => !item.done));
}

/** Replace the whole list, and save: what the dev tools use to seed and to empty it. */
export function replaceItems(items: readonly Item[]): readonly Item[] {
  return saveItems(items.slice(0, MAX_ITEMS));
}

/** The items the list shows, in its order. */
export function listItems(
  items: readonly Item[],
  sort: ItemSort,
  filter: ItemFilter,
): readonly Item[] {
  const shown = items.filter((item) => filter === 'all' || item.done === (filter === 'done'));
  if (sort === 'newest') {
    // saved newest first, and a seeded list shares one date, so keep the saved order for ties
    return shown.toSorted((one, other) => other.createdAt.localeCompare(one.createdAt));
  }
  // numeric: "Item 2" comes before "Item 10"
  return shown.toSorted((one, other) =>
    one.name.localeCompare(other.name, undefined, { numeric: true, sensitivity: 'base' }),
  );
}

/** How many items are not done. */
export const openCount = (items: readonly Item[]): number =>
  items.filter((item) => !item.done).length;

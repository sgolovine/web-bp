import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_ITEMS, MAX_NAME_LENGTH } from '../const/items';
import { ITEMS_KEY } from '../const/storage-keys';
import {
  addItem,
  canSave,
  listItems,
  loadItems,
  openCount,
  removeDone,
  removeItem,
  replaceItems,
  setDone,
} from '../items';
import type { Item } from '../types/items';
import { installBlockedStorage, installMemoryStorage } from './util/memory-storage';

beforeEach(() => {
  installMemoryStorage();
});

const NOON = new Date('2026-06-13T12:00:00.000Z');
const LATER = new Date('2026-06-13T13:00:00.000Z');

/** Two items, the newer one first, as they are saved. */
const two = (): readonly Item[] =>
  addItem(
    addItem([], { name: 'Milk', note: '' }, 'a', NOON),
    { name: 'bread', note: '' },
    'b',
    LATER,
  );

describe('loadItems', () => {
  it('is empty with nothing saved, or with something that is not a list', () => {
    expect(loadItems()).toEqual([]);
    for (const saved of ['{', '[]', '3', '{"items":3}', 'null']) {
      localStorage.setItem(ITEMS_KEY, saved);
      expect(loadItems()).toEqual([]);
    }
  });

  it('is empty where storage is blocked', () => {
    installBlockedStorage();
    expect(loadItems()).toEqual([]);
  });

  it('repairs an item field by field, and drops one without an id or a name', () => {
    const saved = [
      { id: 'a', name: '  Milk  ', note: 7, done: 'yes', createdAt: 'last week' },
      { id: '', name: 'No id' },
      { id: 'b', name: '   ' },
      'not an item',
      { id: 'a', name: 'A second one with a used id' },
    ];
    localStorage.setItem(ITEMS_KEY, JSON.stringify({ v: 1, items: saved }));
    expect(loadItems()).toEqual([
      { id: 'a', name: 'Milk', note: '', done: false, createdAt: new Date(0).toISOString() },
    ]);
  });

  it('gives back what the changes saved', () => {
    const items = setDone(two(), 'a', true);
    expect(loadItems()).toEqual(items);
  });
});

describe('addItem', () => {
  it('puts the new item first, not done, trimmed', () => {
    const [first, second] = addItem(two(), { name: '  Eggs ', note: ' six ' }, 'c', LATER);
    expect(first).toEqual({
      id: 'c',
      name: 'Eggs',
      note: 'six',
      done: false,
      createdAt: LATER.toISOString(),
    });
    expect(second.id).toBe('b');
  });

  it('cuts a name that is too long, and drops the oldest past the limit', () => {
    const long = addItem([], { name: 'x'.repeat(MAX_NAME_LENGTH + 20), note: '' }, 'long');
    expect(long[0].name).toHaveLength(MAX_NAME_LENGTH);
    const full = replaceItems(
      Array.from({ length: MAX_ITEMS }, (_, index) => ({ ...long[0], id: `item-${index}` })),
    );
    const added = addItem(full, { name: 'One more', note: '' }, 'new');
    expect(added).toHaveLength(MAX_ITEMS);
    expect(added[0].id).toBe('new');
    expect(added.at(-1)?.id).toBe(`item-${MAX_ITEMS - 2}`);
  });

  it('needs a name', () => {
    expect(canSave({ name: '', note: 'a note alone' })).toBe(false);
    expect(canSave({ name: '   ', note: '' })).toBe(false);
    expect(canSave({ name: 'Milk', note: '' })).toBe(true);
  });
});

describe('the changes', () => {
  it('mark one item done and not done again', () => {
    const done = setDone(two(), 'a', true);
    expect(done.map((item) => item.done)).toEqual([false, true]);
    expect(openCount(done)).toBe(1);
    expect(openCount(setDone(done, 'a', false))).toBe(2);
  });

  it('delete one item, or every done one', () => {
    expect(removeItem(two(), 'b').map((item) => item.id)).toEqual(['a']);
    expect(removeDone(setDone(two(), 'b', true)).map((item) => item.id)).toEqual(['a']);
    expect(loadItems().map((item) => item.id)).toEqual(['a']);
  });

  it('never change the list they were given', () => {
    const items = two();
    setDone(items, 'a', true);
    removeItem(items, 'a');
    expect(items.map((item) => [item.id, item.done])).toEqual([
      ['b', false],
      ['a', false],
    ]);
  });
});

describe('listItems', () => {
  it('sorts by date, newest first, or by name whatever its case', () => {
    expect(listItems(two().toReversed(), 'newest', 'all').map((item) => item.id)).toEqual([
      'b',
      'a',
    ]);
    expect(listItems(two(), 'name', 'all').map((item) => item.name)).toEqual(['bread', 'Milk']);
  });

  it('reads the numbers in names as numbers', () => {
    const numbered = ['Item 10', 'Item 2', 'Item 1'].map((name, index) => ({
      id: String(index),
      name,
      note: '',
      done: false,
      createdAt: NOON.toISOString(),
    }));
    expect(listItems(numbered, 'name', 'all').map((item) => item.name)).toEqual([
      'Item 1',
      'Item 2',
      'Item 10',
    ]);
  });

  it('filters by what is done', () => {
    const items = setDone(two(), 'a', true);
    expect(listItems(items, 'newest', 'open').map((item) => item.id)).toEqual(['b']);
    expect(listItems(items, 'newest', 'done').map((item) => item.id)).toEqual(['a']);
    expect(listItems(items, 'newest', 'all')).toHaveLength(2);
  });
});

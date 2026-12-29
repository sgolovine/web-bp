import { expect, it } from 'vitest';
import { seedItems } from '../dev-seed';
import { listItems, openCount } from '../items';

it('makes as many items as asked, each with an id of its own', () => {
  const items = seedItems(100, new Date('2026-06-13T12:00:00.000Z'));
  expect(items).toHaveLength(100);
  expect(new Set(items.map((item) => item.id)).size).toBe(100);
});

it('makes some done and some not, in an order that "newest first" keeps', () => {
  const items = seedItems(12, new Date('2026-06-13T12:00:00.000Z'));
  expect(openCount(items)).toBe(8);
  expect(listItems(items, 'newest', 'all')).toEqual(items);
});

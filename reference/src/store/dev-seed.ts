import type { Item } from './types/items';

/**
 * `count` sample items for the dev tools: enough to see how a long list scrolls, sorts and
 * restores its place. Every third one is done. `now` is a parameter so that a test can fix it.
 */
export function seedItems(count: number, now: Date = new Date()): readonly Item[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `sample-${index + 1}`,
    name: `Sample item ${index + 1}`,
    note: index % 2 === 0 ? 'Made by the dev tools.' : '',
    done: index % 3 === 2,
    // a minute apart, so that "newest first" has an order to show
    createdAt: new Date(now.getTime() - index * 60_000).toISOString(),
  }));
}

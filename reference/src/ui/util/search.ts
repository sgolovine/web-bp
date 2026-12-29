import type { ItemsSearch } from '../types/search';

const isShown = (value: unknown): value is 'open' | 'done' => value === 'open' || value === 'done';

/**
 * Validates the Items search params. An unknown value, or a default, becomes `undefined`, so
 * the screen falls back to its default and the URL leaves it out. Every key is set, even to
 * `undefined`: the router merges the result over the raw search, so a key left out would keep
 * its raw value. A plain function, no schema library: it is all a small app needs.
 *
 * `filter` is the old name of `show`. The validator keeps it, because it runs before
 * `beforeLoad`: a param it dropped could never be redirected.
 */
export function validateItemsSearch(search: Record<string, unknown>): ItemsSearch {
  return {
    sort: search.sort === 'name' ? 'name' : undefined,
    show: isShown(search.show) ? search.show : undefined,
    filter: isShown(search.filter) ? search.filter : undefined,
  };
}

/** Where a link with the old `filter` param goes: the same list under the new name. `null` for a current link. */
export function movedItemsSearch(search: ItemsSearch): ItemsSearch | null {
  if (search.filter === undefined) {
    return null;
  }
  return { sort: search.sort, show: search.show ?? search.filter, filter: undefined };
}

import { describe, expect, it } from 'vitest';
import { movedItemsSearch, validateItemsSearch } from '../util/search';

describe('validateItemsSearch', () => {
  it('keeps a valid sort and filter', () => {
    expect(validateItemsSearch({ sort: 'name', show: 'done' })).toEqual({
      sort: 'name',
      show: 'done',
      filter: undefined,
    });
  });

  it('leaves out the defaults, so the URL stays bare', () => {
    const bare = validateItemsSearch({ sort: 'newest', show: 'all' });
    expect(Object.values(bare).every((value) => value === undefined)).toBe(true);
  });

  it('falls back to the defaults for values it does not know', () => {
    for (const raw of [{ sort: 'shuffled', show: 'some' }, { sort: 3, show: ['done'] }, {}]) {
      const validated = validateItemsSearch(raw);
      expect(validated.sort).toBeUndefined();
      expect(validated.show).toBeUndefined();
    }
  });

  it('sets every key, so an invalid raw value is overridden rather than kept', () => {
    // the router merges the validated search over the raw one
    expect(Object.keys(validateItemsSearch({ sort: 'bogus' }))).toEqual(['sort', 'show', 'filter']);
  });
});

describe('movedItemsSearch', () => {
  it('is null for a link of today', () => {
    expect(movedItemsSearch(validateItemsSearch({ show: 'done' }))).toBeNull();
    expect(movedItemsSearch(validateItemsSearch({}))).toBeNull();
  });

  it('gives a link with the old `filter` the same list under `show`', () => {
    expect(movedItemsSearch(validateItemsSearch({ filter: 'done', sort: 'name' }))).toEqual({
      sort: 'name',
      show: 'done',
      filter: undefined,
    });
  });

  it('lets the new name win when a link has both', () => {
    expect(movedItemsSearch(validateItemsSearch({ filter: 'done', show: 'open' }))?.show).toBe(
      'open',
    );
  });
});

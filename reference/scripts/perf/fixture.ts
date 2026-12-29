import { ITEMS_KEY, STARTED_KEY } from '../../src/store/const/storage-keys.ts';
import { seedItems } from '../../src/store/dev-seed.ts';
import { FIXTURE_NOW } from './const.ts';

/**
 * The save a journey starts from: a browser that has used the app, with `count` sample items.
 * The same every time, and never anyone's real save. Both builds get the same one, so it must
 * hold nothing that only the candidate can read: a new kind of data belongs in a journey of its
 * own, with a `featureFile`.
 */
export function fixture(count: number): Record<string, string> {
  return {
    [STARTED_KEY]: FIXTURE_NOW.toISOString(),
    // the shape src/store/items.ts saves; the test reads it back through the store
    [ITEMS_KEY]: JSON.stringify({ v: 1, items: seedItems(count, FIXTURE_NOW) }),
  };
}

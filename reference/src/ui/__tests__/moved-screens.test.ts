import { isRedirect } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';
import { Route as ItemsRoute } from '../../routes/_app/items';
import { Route as OldAppearanceRoute } from '../../routes/_app/menu_.theme';
import { validateItemsSearch } from '../util/search';

/** What a route's `beforeLoad` throws, if anything. Only what the guards here read is passed in. */
function thrownBy(route: { options: { beforeLoad?: unknown } }, search: object = {}): unknown {
  const beforeLoad = route.options.beforeLoad as
    | ((context: { search: object }) => void)
    | undefined;
  try {
    beforeLoad?.({ search });
  } catch (error) {
    return error;
  }
}

/**
 * Every address that ever shipped keeps working. A screen or a param that moves gets a case
 * here, so that the redirect can't be tidied away later.
 */
describe('addresses that moved', () => {
  it('sends /menu/theme to Appearance, in place of the old entry', () => {
    const moved = thrownBy(OldAppearanceRoute);
    expect(isRedirect(moved) && moved.options.to).toBe('/menu/appearance');
    // replace: Back must not land on the old address and bounce forward again
    expect(isRedirect(moved) && moved.options.replace).toBe(true);
  });

  it('sends /items?filter=done to /items?show=done', () => {
    const moved = thrownBy(ItemsRoute, validateItemsSearch({ filter: 'done' }));
    expect(isRedirect(moved) && moved.options.to).toBe('/items');
    expect(isRedirect(moved) && moved.options.search).toEqual({
      sort: undefined,
      show: 'done',
      filter: undefined,
    });
    expect(isRedirect(moved) && moved.options.replace).toBe(true);
  });

  it('leaves a link of today alone', () => {
    expect(thrownBy(ItemsRoute, validateItemsSearch({ show: 'done' }))).toBeUndefined();
  });
});

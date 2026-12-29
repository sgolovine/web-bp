import type { ItemFilter, ItemSort } from '../../store/types/items';

/** The Items list's view state, in the URL: what a link, Back or a reload should keep. */
export interface ItemsSearch {
  /** `undefined` is the default order, newest first, which the URL leaves out. */
  sort?: Exclude<ItemSort, 'newest'> | undefined;
  /** `undefined` is every item, which the URL leaves out. */
  show?: Exclude<ItemFilter, 'all'> | undefined;
  /** The old name of `show`, kept only for the route to redirect a saved link. */
  filter?: Exclude<ItemFilter, 'all'> | undefined;
}

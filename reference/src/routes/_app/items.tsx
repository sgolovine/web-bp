import { createFileRoute, redirect } from '@tanstack/react-router';
import { Items } from '@/ui/items';
import { movedItemsSearch, validateItemsSearch } from '@/ui/util/search';

/**
 * Items, sorted by `?sort=` and filtered by `?show=`. Both are view state, so they live in the
 * URL: a link, Back and a reload keep them. Each is left out at its default. A link from when
 * `show` was called `filter` goes to the same list.
 */
export const Route = createFileRoute('/_app/items')({
  validateSearch: validateItemsSearch,
  beforeLoad: ({ search }) => {
    const moved = movedItemsSearch(search);
    if (moved) {
      throw redirect({ to: '/items', search: moved, replace: true });
    }
  },
  component: ItemsRoute,
});

function ItemsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  // A change of view replaces the history entry, so Back doesn't step through every sort and
  // filter, and keeps the scroll position: the list is the same list.
  const setView = (patch: Record<string, unknown>) =>
    void navigate({
      search: (previous) => validateItemsSearch({ ...previous, ...patch }),
      replace: true,
      resetScroll: false,
    });
  return (
    <Items
      sort={search.sort ?? 'newest'}
      show={search.show ?? 'all'}
      onSortChange={(sort) => setView({ sort })}
      onShowChange={(show) => setView({ show })}
    />
  );
}

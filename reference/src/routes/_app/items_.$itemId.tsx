import { createFileRoute, Navigate } from '@tanstack/react-router';
import { useState } from 'react';
import { ItemDetail } from '@/ui/item-detail';
import { useApp } from '@/ui/use-app';

/**
 * One item, below Items (`items_`: beside the list in the URL, not inside its layout). The id
 * is in the path, so the screen can be linked to and survives a reload.
 */
export const Route = createFileRoute('/_app/items_/$itemId')({ component: ItemRoute });

function ItemRoute() {
  const { itemId } = Route.useParams();
  const { items } = useApp();
  const saved = items.find((item) => item.id === itemId);
  // The item as last seen. Deleting it leaves the screen, and until the navigation lands the
  // screen keeps showing it: nothing flashes on the way out.
  const [item, setItem] = useState(saved);
  if (saved && saved !== item) {
    setItem(saved);
  }
  if (!item) {
    // a link to an item that is gone: there is nothing to show, and nothing to go back to
    return <Navigate to="/items" replace />;
  }
  return <ItemDetail item={item} />;
}

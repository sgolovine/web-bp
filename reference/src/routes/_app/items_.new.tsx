import { createFileRoute } from '@tanstack/react-router';
import { NewItem } from '@/ui/new-item';

/**
 * New item, a full-screen task. `fullScreen` is what makes it one: the shell reads it and draws
 * no header and no bottom bar (`useFullScreenTask`).
 */
export const Route = createFileRoute('/_app/items_/new')({
  staticData: { fullScreen: true },
  component: NewItem,
});

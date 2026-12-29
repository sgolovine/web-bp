import { createFileRoute } from '@tanstack/react-router';
import { App } from '@/ui/app';

/**
 * The layout around every section: the app shell, which owns the saves and shares them with
 * the routes below it. A route file only wires a URL to a screen in src/ui.
 */
export const Route = createFileRoute('/_app')({
  component: App,
});

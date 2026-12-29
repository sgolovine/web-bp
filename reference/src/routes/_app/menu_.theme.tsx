import { createFileRoute, redirect } from '@tanstack/react-router';

/**
 * Appearance was at `/menu/theme` once. A URL that ever shipped keeps working: a bookmark, a
 * shared link or an installed app's shortcut may still hold it. So a screen that moves leaves
 * a route like this behind, and a test (src/ui/__tests__/moved-screens.test.ts).
 */
export const Route = createFileRoute('/_app/menu_/theme')({
  beforeLoad: () => {
    // replace: Back must not land on the old address and bounce forward again
    throw redirect({ to: '/menu/appearance', replace: true });
  },
});

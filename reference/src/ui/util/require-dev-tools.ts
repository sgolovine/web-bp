import { redirect } from '@tanstack/react-router';
import { loadSettings } from '../../store/settings';

/**
 * A `beforeLoad` for the dev tools' route, in every build: with the dev tools off, it goes to
 * the screen that turns them on. A setting decides, never the build: the tools must be there
 * in the installed app on the owner's phone. It reads the save, since a route guard runs
 * outside the app shell that shares the settings.
 */
export function requireDevTools(): void {
  // the dev server matches routes in Node, which has no save: the browser asks again
  if (typeof window === 'undefined') {
    return;
  }
  if (!loadSettings().devTools) {
    throw redirect({ to: '/menu/info', replace: true });
  }
}

import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';
import { ErrorScreen } from './ui/error-screen';

export function getRouter() {
  return createRouter({
    routeTree,
    // The page scrolls, so the router restores its position by itself on Back and on reload.
    // A list that scrolls on its own names itself with `data-scroll-restoration-id`.
    scrollRestoration: true,
    // What takes the place of any route that throws, the root route too. Set here and not as a
    // route's `errorComponent`: this file is in the first bundle, while a route's own components
    // are in its chunk, and a chunk that didn't load is one of the things this is for.
    defaultErrorComponent: ErrorScreen,
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
  /** What a route can say about itself in `staticData`. */
  interface StaticDataRouteOption {
    /**
     * A full-screen task: no header, no bottom bar, and nothing may interrupt it. Read it with
     * `useFullScreenTask` (src/ui/use-full-screen.ts).
     */
    fullScreen?: boolean;
  }
}

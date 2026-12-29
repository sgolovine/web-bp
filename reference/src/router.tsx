import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';

export function getRouter() {
  return createRouter({
    routeTree,
    // The page scrolls, so the router restores its position by itself on Back and on reload.
    // A list that scrolls on its own names itself with `data-scroll-restoration-id`.
    scrollRestoration: true,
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

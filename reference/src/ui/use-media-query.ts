import { useSyncExternalStore } from 'react';

/**
 * Whether a CSS media query currently matches, kept up to date as it changes. No server
 * snapshot: it only works below `ClientOnly`, where every route renders. Prefer a Tailwind
 * breakpoint when only the look differs; use this when the two sizes render different
 * components (a drawer or a dialog).
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (callback) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener('change', callback);
      return () => mediaQuery.removeEventListener('change', callback);
    },
    () => window.matchMedia(query).matches,
  );
}

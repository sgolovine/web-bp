import { useMatches } from '@tanstack/react-router';

/**
 * Whether the screen on show is a full-screen task: a route says so itself, with
 * `staticData: { fullScreen: true }` (typed in src/router.tsx). The shell reads it to hide the
 * header and the bottom bar, and anything that must not interrupt a task reads it too. This is
 * the one place that knows; never keep a list of paths beside it.
 */
export const useFullScreenTask = (): boolean =>
  useMatches({ select: (matches) => matches.some((match) => match.staticData.fullScreen) });

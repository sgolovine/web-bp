import { useMatches, useRouter } from '@tanstack/react-router';
import { useCallback } from 'react';

/** Whether one of the routes on show calls itself a full-screen task. */
const hasTask = (matches: readonly { staticData: { fullScreen?: boolean } }[]): boolean =>
  matches.some((match) => match.staticData.fullScreen === true);

/**
 * Whether the screen on show is a full-screen task: a route says so itself, with
 * `staticData: { fullScreen: true }` (typed in src/router.tsx). The shell reads it to hide the
 * header and the bottom bar, and anything that must not interrupt a task reads it too. This is
 * the one place that knows; never keep a list of paths beside it.
 */
export const useFullScreenTask = (): boolean => useMatches({ select: hasTask });

/**
 * The same question for code that asks later, outside a render: the update prompt polls it
 * while it waits for a quiet moment (src/update/quiet-moment.ts), so its sheet never opens over
 * a task, where the reload would throw away what the user typed.
 */
export function useInFullScreenTask(): () => boolean {
  const router = useRouter();
  return useCallback(() => hasTask(router.state.matches), [router]);
}

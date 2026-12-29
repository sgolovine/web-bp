import { type LinkProps, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router';

/**
 * Leaves a screen below a section: back to the history entry it opened from, or to its section
 * on a deep link, which has none. Every way out of a screen goes through this.
 */
export function useLeave(section: NonNullable<LinkProps['to']>) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const navigate = useNavigate();
  return () => {
    if (canGoBack) {
      router.history.back();
    } else {
      void navigate({ to: section, replace: true });
    }
  };
}

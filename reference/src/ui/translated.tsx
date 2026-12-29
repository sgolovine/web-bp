import i18next from 'i18next';
import { type ReactNode, useEffect, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { startI18n } from '../i18n/i18n';
import { loadSettings } from '../store/settings';

// As this file loads, so that a language with a file to load asks for it before the first
// render. In the browser only: the build renders the shell in Node, which has no settings.
if (typeof window !== 'undefined') {
  void startI18n(loadSettings().language);
}

/** Calls `onStart` when i18next has started. */
function subscribe(onStart: () => void) {
  i18next.on('initialized', onStart);
  return () => i18next.off('initialized', onStart);
}

/** Tells the page which language it is in: the shell is prerendered as English. */
function DocumentLanguage({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  // a language that failed to load shows English, which is then the resolved one
  const shown = i18n.resolvedLanguage;
  useEffect(() => {
    if (!shown) {
      return;
    }
    document.documentElement.setAttribute('lang', shown);
    document.documentElement.setAttribute('dir', i18n.dir(shown));
  }, [i18n, shown]);
  return children;
}

/**
 * Everything with text in it. English is there from the first render. With another language it
 * shows nothing until that is in, so English never flashes first.
 */
export function Translated({ children }: { children: ReactNode }) {
  const started = useSyncExternalStore(
    subscribe,
    () => i18next.isInitialized,
    () => false,
  );
  return started && <DocumentLanguage>{children}</DocumentLanguage>;
}

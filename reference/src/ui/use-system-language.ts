import { useEffect } from 'react';
import { switchLanguage } from '../i18n/i18n';

/** Follows the browser when the user changes its language, for as long as `following`. */
export function useSystemLanguage(following: boolean) {
  useEffect(() => {
    if (!following) {
      return;
    }
    // if the language can't be loaded, the app stays in the one it was in
    const follow = () => void switchLanguage('system');
    window.addEventListener('languagechange', follow);
    return () => window.removeEventListener('languagechange', follow);
  }, [following]);
}

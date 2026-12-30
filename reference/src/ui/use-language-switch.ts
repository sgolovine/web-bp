import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/toast';
import { languageName } from '../i18n/available';
import { isShown, switchLanguage, wantedLanguage } from '../i18n/i18n';
import type { LanguageChoice } from '../i18n/languages';

/** The toast about a language that didn't load: one at a time, however often it fails. */
const FAILED_TOAST = 'language-failed';

/**
 * Changes the language, and hands the choice to `save` once it is on screen. A toast says when
 * a language couldn't be loaded, and tries again. That also goes for `saved`, the one the app
 * was to start in. `pending` is the choice still loading or not yet saved, if any: another
 * choice replaces it.
 */
export function useLanguageSwitch(saved: LanguageChoice, save: (choice: LanguageChoice) => void) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<LanguageChoice>();
  // The choice that is on screen and still to be saved. A language loads for a while, and the
  // `save` that `switchTo` was called with belongs to the render of that tap: it would save the
  // settings as they were then, over whatever the user changed since. So the save happens in an
  // effect, with the `save` of the render that is current when the language has arrived.
  const [arrived, setArrived] = useState<LanguageChoice>();
  const saveArrived = useEffectEvent(save);
  useEffect(() => {
    if (arrived === undefined) {
      return;
    }
    saveArrived(arrived);
    setArrived(undefined);
  }, [arrived]);

  const switchTo = async (choice: LanguageChoice): Promise<void> => {
    setPending(choice);
    const result = await switchLanguage(choice);
    // the choice that replaced it is the one pending now
    if (result === 'replaced') {
      return;
    }
    setPending(undefined);
    if (result === 'changed') {
      toast.dismiss(FAILED_TOAST);
      setArrived(choice);
    }
    if (result === 'failed') {
      sayFailed(choice);
    }
  };

  const sayFailed = (choice: LanguageChoice) =>
    toast.error(t('menu.language.failed', { language: languageName(wantedLanguage(choice)) }), {
      id: FAILED_TOAST,
      description: t('menu.language.failedNote'),
      action: { label: t('menu.language.retry'), onAction: () => void switchTo(choice) },
    });

  // biome-ignore lint/correctness/useExhaustiveDependencies: only about the start; a later switch says so itself
  useEffect(() => {
    if (!isShown(saved)) {
      sayFailed(saved);
    }
  }, []);

  return {
    pending: pending ?? arrived,
    switchTo: (choice: LanguageChoice) => void switchTo(choice),
  };
}

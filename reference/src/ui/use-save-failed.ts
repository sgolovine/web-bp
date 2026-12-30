import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/toast';
import { onSaveFailed } from '../store/util/storage';

/** The toast about a save that failed: one, even when one action saves twice. */
const SAVE_FAILED_TOAST = 'save-failed';

/**
 * Tells the user that a change did not reach storage, and lets the app go on with what it holds
 * in memory. Once for each time the app is open: a storage that is full stays full, and a toast
 * at every tap would be noise. It stays until it is closed, since nothing says it again.
 */
export function useSaveFailed(): void {
  const { t } = useTranslation();
  const [told, setTold] = useState(false);

  useEffect(() => {
    if (told) {
      return;
    }
    return onSaveFailed(() => {
      setTold(true);
      toast.error(t('common.saveFailed'), {
        id: SAVE_FAILED_TOAST,
        description: t('common.saveFailedNote'),
        duration: Number.POSITIVE_INFINITY,
      });
    });
  }, [told, t]);
}

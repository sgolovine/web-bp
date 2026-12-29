import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/toast';
import { APP_VERSION } from '../update/const';
import { loadLastVersion, saveLastVersion } from '../update/last-version';
import { loadNews } from '../update/news';
import { quietMoment } from '../update/quiet-moment';
import type { UpdateNews } from '../update/types';
import { compareVersions, hasNotes } from '../update/util';
import { APP_NAME } from './const/app-name';
import { UpdateSheet } from './update-sheet';
import { useInFullScreenTask } from './use-full-screen';

/**
 * Tells the user about an update that went in without the update sheet: a downloaded version
 * installs itself once the app is fully closed, so the next launch is already on it. With
 * notes it opens the sheet at a quiet moment; without, a toast names the version. Calls
 * `onDone` when there is nothing (more) to tell.
 *
 * It saves a key, so it must stay inside the first-visit gate: under that page a save would
 * make the browser count as one that has used the app.
 */
export function WhatsNew({ onDone }: { onDone(): void }) {
  const { t } = useTranslation();
  const inTask = useInFullScreenTask();
  const [last] = useState(loadLastVersion);
  const [news, setNews] = useState<UpdateNews | null>(null);
  const [open, setOpen] = useState(false);
  const done = useEffectEvent(onDone);
  const announce = useEffectEvent(() =>
    toast(t('update.updatedTo', { app: APP_NAME, version: APP_VERSION })),
  );

  useEffect(() => {
    // the first launch ever has no last version: note this one and say nothing
    if (!last || compareVersions(APP_VERSION, last) <= 0) {
      saveLastVersion(APP_VERSION);
      done();
      return;
    }
    const controller = new AbortController();
    const tell = async () => {
      // from their last version up to this one, not past it: a newer deploy is UpdatePrompt's
      const loaded = await loadNews(last, fetch, APP_VERSION);
      await quietMoment(controller.signal, inTask);
      // only now: an app closed before this tells it at the next launch
      saveLastVersion(APP_VERSION);
      if (loaded && hasNotes(loaded.notes)) {
        setNews(loaded);
        setOpen(true);
        return;
      }
      announce();
      done();
    };
    void tell();
    return () => controller.abort();
  }, [last, inTask]);

  if (!last) {
    return null;
  }
  return (
    <UpdateSheet
      open={open}
      current={last}
      news={news}
      onClose={() => {
        setOpen(false);
        onDone();
      }}
    />
  );
}

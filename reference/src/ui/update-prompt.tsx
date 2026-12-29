import { useEffect, useState } from 'react';
import { APP_VERSION } from '../update/const';
import { saveLastVersion } from '../update/last-version';
import { loadNews } from '../update/news';
import { quietMoment } from '../update/quiet-moment';
import { loadSnooze, offerFrom, saveSnooze } from '../update/snooze';
import type { PendingUpdate, UpdateNews } from '../update/types';
import { nextDay } from '../update/util';
import { UpdateSheet } from './update-sheet';
import { useInFullScreenTask } from './use-full-screen';

/**
 * Offers a new version that has downloaded: opens the update sheet at the next quiet moment,
 * so never over a sheet or a full-screen task. "Later" puts that version off to the next day;
 * a newer one, which comes as a new `update` object, is offered at once. A user who looks for
 * an update themselves gets it right away, also one they put off. Mounted only while an update
 * waits.
 */
export function UpdatePrompt({
  update,
  asked,
}: {
  update: PendingUpdate;
  /** How often the user has looked for an update and got one. */
  asked: number;
}) {
  const inTask = useInFullScreenTask();
  // the last of those that a closed sheet answered
  const [answered, setAnswered] = useState(0);
  const [snooze, setSnooze] = useState(loadSnooze);
  const [open, setOpen] = useState(false);
  const [news, setNews] = useState<UpdateNews | null>(null);

  // `update` is not read in the effect, and must still run it again: each version that
  // downloads comes as a new object, and without it here a second one is never looked at.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new update object is a newer version, to look at afresh
  useEffect(() => {
    if (open) {
      return;
    }
    const controller = new AbortController();
    const offer = async () => {
      // `null` when the notes can't be loaded: the sheet opens all the same
      const loaded = await loadNews();
      // they asked, so no waiting for a quiet moment and no "Later"
      if (asked === answered) {
        await quietMoment(controller.signal, inTask, offerFrom(snooze, loaded));
      }
      if (controller.signal.aborted) {
        return;
      }
      setNews(loaded);
      setOpen(true);
    };
    void offer();
    return () => controller.abort();
  }, [open, snooze, update, asked, answered, inTask]);

  return (
    <UpdateSheet
      open={open}
      current={APP_VERSION}
      news={news}
      onUpdate={() => {
        // they have read these notes, so WhatsNew needn't show them after the reload
        if (news) {
          saveLastVersion(news.version);
        }
        update.accept();
      }}
      onClose={() => {
        const later = { version: news?.version ?? null, until: nextDay(new Date()) };
        saveSnooze(later);
        setSnooze(later);
        setAnswered(asked);
        setOpen(false);
      }}
    />
  );
}

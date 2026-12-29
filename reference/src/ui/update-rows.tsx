import type { ParseKeys } from 'i18next';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { checkForUpdate } from '../update/check';
import { APP_VERSION } from '../update/const';
import { loadNotes } from '../update/news';
import type { UpdateCheck, UpdateNews } from '../update/types';
import { APP_NAME } from './const/app-name';
import { ActionRow, SettingsGroup } from './rows';
import { OfferUpdateContext } from './update-context';
import { UpdateSheet } from './update-sheet';

/** The line under Check for updates, before, during and after a check. */
const CHECK_NOTES = {
  idle: 'menu.info.checkNote',
  checking: 'menu.info.checking',
  ready: 'menu.info.ready',
  current: 'menu.info.current',
  failed: 'menu.info.checkFailed',
} as const satisfies Record<UpdateCheck | 'idle' | 'checking', ParseKeys>;

/** The version the user is on, with its notes in the update sheet, and a check for the next. */
export function UpdateRows() {
  const { t } = useTranslation();
  const offerUpdate = useContext(OfferUpdateContext);
  const [check, setCheck] = useState<keyof typeof CHECK_NOTES>('idle');
  const [notes, setNotes] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [news, setNews] = useState<UpdateNews | null>(null);
  const [open, setOpen] = useState(false);
  // both end in a sheet, so one at a time
  const busy = check === 'checking' || notes === 'loading';
  // Aborted once the screen closes: a request still under way then opens no sheet over the
  // screen the user moved on to. Made in the effect, so that a second mount gets a fresh one.
  const [left, setLeft] = useState<AbortSignal>();
  useEffect(() => {
    const controller = new AbortController();
    setLeft(controller.signal);
    return () => controller.abort();
  }, []);

  const showNotes = async () => {
    setNotes('loading');
    const loaded = await loadNotes();
    if (left?.aborted) {
      return;
    }
    setNotes(loaded ? 'idle' : 'failed');
    if (!loaded) {
      return;
    }
    setNews(loaded);
    setOpen(true);
  };
  const lookForUpdate = async () => {
    setCheck('checking');
    const found = await checkForUpdate();
    if (left?.aborted) {
      return;
    }
    setCheck(found);
    // the sheet is the root route's: it opens there at once, also for a version put off
    if (found === 'ready') {
      offerUpdate();
    }
  };

  return (
    <SettingsGroup title={t('menu.info.updates')}>
      <ActionRow
        label={t('menu.info.version', { version: APP_VERSION })}
        note={t(notes === 'failed' ? 'menu.info.notesFailed' : 'menu.info.whatsNew')}
        disabled={busy}
        onClick={showNotes}
      />
      <ActionRow
        label={t('menu.info.check')}
        note={t(CHECK_NOTES[check], { app: APP_NAME })}
        disabled={busy}
        onClick={lookForUpdate}
      />
      {/* inside the group, not at the root: only this screen opens it, at a tap */}
      <UpdateSheet open={open} current={APP_VERSION} news={news} onClose={() => setOpen(false)} />
    </SettingsGroup>
  );
}

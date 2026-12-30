import { cn } from 'cn';
import { ArrowRightIcon, Loader2Icon } from 'lucide-react';
import { useId, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
} from '@/components/ui/drawer';
import { NOTE_KINDS } from '../update/const';
import type { NoteKind, UpdateNews } from '../update/types';
import { hasNotes } from '../update/util';
import { BigButton } from './big-button';
import { APP_NAME } from './const/app-name';
import { DESKTOP } from './const/media';
import { NOTE_STYLES } from './const/update-sheet';
import { useMediaQuery } from './use-media-query';
import { focusContent } from './util/focus-content';

interface UpdateSheetProps {
  open: boolean;
  /** The version the user has, or had before an update that is already in. */
  current: string;
  /** The version they get and its notes; `null` when those couldn't be loaded. */
  news: UpdateNews | null;
  /** Starts the update, which ends in a reload. Left out when it is already in. */
  onUpdate?(): void;
  /** "Later", "Got it" or any other way of closing it. */
  onClose(): void;
}

/**
 * A new version is ready, or already in: which one, what it brings and, when it is only ready,
 * the button to get it. With the news of the version the user is on, it is that version's
 * notes. One component for all three, so they can't drift apart.
 *
 * A bottom drawer on phones, a dialog from md up, like `ResponsiveSheet`; not built on it,
 * because its head (the icon and the two versions) and its buttons are its own.
 */
export function UpdateSheet({ open, current, news, onUpdate, onClose }: UpdateSheetProps) {
  const { t } = useTranslation();
  const desktop = useMediaQuery(DESKTOP);
  const [updating, setUpdating] = useState(false);
  // the reload is on its way: closing the sheet wouldn't stop it
  const onOpenChange = (next: boolean) => {
    if (!next && !updating) {
      onClose();
    }
  };
  const installedTitle = news?.version === current ? 'update.whatsNew' : 'update.updated';
  const title = t(onUpdate ? 'update.title' : installedTitle, { app: APP_NAME });
  const versions = <Versions current={current} next={news?.version} installed={!onUpdate} />;
  const notes = <Notes news={news} />;
  const actions = onUpdate ? (
    <>
      <BigButton
        disabled={updating}
        onClick={() => {
          setUpdating(true);
          onUpdate();
        }}
      >
        {updating ? (
          <>
            <Loader2Icon className="animate-spin motion-reduce:animate-none" aria-hidden />
            {t('update.updating')}
          </>
        ) : (
          t('update.start')
        )}
      </BigButton>
      <BigButton variant="ghost" disabled={updating} onClick={onClose}>
        {t('update.later')}
      </BigButton>
    </>
  ) : (
    <BigButton onClick={onClose}>{t('update.gotIt')}</BigButton>
  );

  if (desktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {/* The dialog itself takes the focus, not "Update now": the user reads the sheet
            before choosing anything in it. No cross: its buttons are the ways out. */}
        <DialogContent
          initialFocus="content"
          showCloseButton={false}
          className="flex max-h-[calc(100dvh-4rem)] flex-col gap-5 p-6 sm:max-w-md"
        >
          <div className="flex shrink-0 items-center gap-4">
            <AppIcon />
            <div className="flex flex-col gap-1.5">
              <DialogTitle className="text-2xl leading-tight font-semibold">{title}</DialogTitle>
              <DialogDescription render={<div />}>{versions}</DialogDescription>
            </div>
          </div>
          {/* the notes scroll; the head and the buttons stay put */}
          <div className="-mx-6 min-h-0 overflow-y-auto px-6">{notes}</div>
          <div className="flex shrink-0 flex-col gap-2">{actions}</div>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent onOpenAutoFocus={focusContent}>
        <div className="flex shrink-0 items-center gap-4 p-4">
          <AppIcon />
          <div className="flex flex-col gap-1.5">
            <DrawerTitle className="text-2xl leading-tight font-semibold">{title}</DrawerTitle>
            <DrawerDescription asChild>
              <div>{versions}</div>
            </DrawerDescription>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-2">{notes}</div>
        <DrawerFooter className="pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {actions}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

/**
 * The app's icon, as on the home screen. Precached, so it shows offline too. The ring gives its
 * dark tile an edge on a dark sheet, with the tile's own corners (14 of its 64 units).
 */
function AppIcon() {
  return (
    <img
      src="/pwa-192x192.png"
      alt=""
      className="size-14 shrink-0 rounded-[22%] ring-1 ring-foreground/15"
    />
  );
}

/** The user's version and the one they get, or only theirs when no next one is known. */
function Versions({
  current,
  next,
  installed,
}: {
  current: string;
  next?: string;
  installed: boolean;
}) {
  if (!next || next === current) {
    return (
      <span className="tabular-nums">
        <Trans
          i18nKey="update.have"
          values={{ version: current }}
          components={{ words: <span /> }}
        />
      </span>
    );
  }
  // Two badges and an arrow say it to the eye; the words are there for a screen reader, which
  // gets "You have 0.4.2" and then "the update is 0.6.0".
  const words = <span className="sr-only" />;
  return (
    <span className="flex items-center gap-2 tabular-nums">
      <Badge variant="secondary" className="text-sm">
        <Trans
          i18nKey={installed ? 'update.had' : 'update.have'}
          values={{ version: current }}
          components={{ words }}
        />
      </Badge>
      <ArrowRightIcon className="size-4" aria-hidden />
      <Badge className="text-sm">
        <Trans
          i18nKey={installed ? 'update.now' : 'update.next'}
          values={{ version: next }}
          components={{ words }}
        />
      </Badge>
    </span>
  );
}

/** The notes by kind, or one line in their place: the sheet always says something. */
function Notes({ news }: { news: UpdateNews | null }) {
  const { t } = useTranslation();
  if (!news || !hasNotes(news.notes)) {
    // a release without notes, or notes that couldn't be loaded: neither holds the update back
    return (
      <p className="text-base">{t(news ? 'update.noNotes' : 'update.noNews', { app: APP_NAME })}</p>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {NOTE_KINDS.filter(({ kind }) => news.notes[kind].length > 0).map(({ kind }) => (
        <NoteGroup key={kind} kind={kind} notes={news.notes[kind]} />
      ))}
    </div>
  );
}

function NoteGroup({ kind, notes }: { kind: NoteKind; notes: readonly string[] }) {
  const { t } = useTranslation();
  const headingId = useId();
  const { heading, icon: Icon, className } = NOTE_STYLES[kind];
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3
        id={headingId}
        className={cn('flex items-center gap-2 font-heading text-base font-semibold', className)}
      >
        <Icon className="size-4" aria-hidden />
        {t(heading)}
      </h3>
      {/* the notes are written in English only, so a screen reader must read them as English */}
      <ul
        lang="en"
        className="flex list-disc flex-col gap-1.5 pl-6 text-base leading-snug marker:text-muted-foreground"
      >
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </section>
  );
}

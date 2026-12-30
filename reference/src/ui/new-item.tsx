import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MAX_NAME_LENGTH, MAX_NOTE_LENGTH } from '../store/const/items';
import { canSave } from '../store/items';
import type { ItemDraft } from '../store/types/items';
import { ActionBar } from './action-bar';
import { BigButton } from './big-button';
import { Confirm, ConfirmSheet } from './confirm';
import { ScreenHeader } from './screen-header';
import { useApp } from './use-app';
import { useAsksFirst } from './use-asks-first';
import { useLeave } from './use-leave';

/**
 * New item, a full-screen task: a cross and no header or bottom bar (its route says so with
 * `staticData`), because leaving throws away what was typed. The draft is mid-action state: it
 * lives in the component, not in the URL or in storage.
 */
export function NewItem() {
  const { t } = useTranslation();
  const { addItem } = useApp();
  const leave = useLeave('/items');
  const asksFirst = useAsksFirst('discardDraft');
  const [draft, setDraft] = useState<ItemDraft>({ name: '', note: '' });
  const [asking, setAsking] = useState(false);
  const nameId = useId();
  const noteId = useId();
  const reasonId = useId();
  const ready = canSave(draft);
  const typed = draft.name !== '' || draft.note !== '';

  return (
    // Its own way to fill the screen, since the shell draws nothing around a task: as tall as
    // the screen at least, with the action bar at the bottom of it.
    <form
      className="flex min-h-dvh flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) {
          addItem(draft);
          leave();
        }
      }}
    >
      <ScreenHeader
        title={t('items.new.title')}
        leave="close"
        closeLabel={t('items.new.close')}
        // nothing typed, nothing to lose: no question
        onLeave={() => (typed && asksFirst ? setAsking(true) : leave())}
      />
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 py-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor={nameId}>{t('items.new.name')}</Label>
          <Input
            id={nameId}
            // 16px text on phones (the generated `text-base md:text-sm`): below that iOS zooms
            // the page into a focused field. Tall enough for a thumb.
            className="h-12"
            value={draft.name}
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            autoCapitalize="sentences"
            // Enter in a one-line field submits the form, so the key says what it does
            enterKeyHint="done"
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={noteId}>{t('items.new.note')}</Label>
          <Textarea
            id={noteId}
            className="min-h-28 resize-none"
            value={draft.note}
            maxLength={MAX_NOTE_LENGTH}
            autoCapitalize="sentences"
            // no `enterKeyHint`: the key adds a line here, and its own label says so
            onChange={(event) => setDraft({ ...draft, note: event.target.value })}
          />
        </div>
      </div>
      <ActionBar>
        {/* The reason goes into the control it explains: a disabled button says what it waits
            for, and no line appears under it to say so. */}
        <BigButton
          type="submit"
          disabled={!ready}
          // still reachable, so that a screen reader finds the reason
          focusableWhenDisabled
          aria-label={t('items.new.save')}
          aria-describedby={ready ? undefined : reasonId}
        >
          {ready ? t('items.new.save') : t('items.new.nameFirst')}
        </BigButton>
        {!ready && (
          <span id={reasonId} className="sr-only">
            {t('items.new.nameFirst')}
          </span>
        )}
      </ActionBar>
      <Confirm open={asking} onOpenChange={setAsking}>
        <ConfirmSheet
          title={t('items.new.discard.ask')}
          description={t('items.new.discard.note')}
          keepLabel={t('items.new.discard.keep')}
          actLabel={t('items.new.discard.act')}
          destructive
          onAct={leave}
        />
      </Confirm>
    </form>
  );
}

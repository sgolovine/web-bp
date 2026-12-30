import { CheckIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Item } from '../store/types/items';
import { ActionBar } from './action-bar';
import { BigButton } from './big-button';
import { Confirm, ConfirmSheet } from './confirm';
import { ConfirmTrigger } from './confirm-trigger';
import { ITEM_RULES } from './const/rules';
import { SubScreen } from './sub-screen';
import { useApp } from './use-app';
import { useLeave } from './use-leave';

/** How long the "Marked done" pill stays. */
const SAID_MS = 2000;

/**
 * One item, a sub-screen of Items. Marking it done changes what the bottom of the screen
 * offers, and nothing on the screen moves when it does: see the comments at each technique.
 */
export function ItemDetail({ item }: { item: Item }) {
  const { t, i18n } = useTranslation();
  const { setDone, removeItem } = useApp();
  const leave = useLeave('/items');
  const [said, setSaid] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  const markRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!said) {
      return;
    }
    const timeout = window.setTimeout(() => setSaid(false), SAID_MS);
    return () => window.clearTimeout(timeout);
  }, [said]);

  // The button just pressed goes inert, and focus would fall back to the page: hand it to the
  // one that takes its place. In an effect, since that one is inert until the change is drawn.
  const [acted, setActed] = useState(false);
  useEffect(() => {
    if (acted) {
      (item.done ? backRef : markRef).current?.focus();
    }
  }, [acted, item.done]);

  const mark = (done: boolean) => {
    setActed(true);
    setDone(item.id, done);
    setSaid(done);
  };

  return (
    <SubScreen
      title={t('items.detail.title')}
      section="/items"
      rulesTitle={t('items.rules.title')}
      rules={ITEM_RULES.map((rule) => t(rule))}
      status={item.done ? t('items.done') : t('items.open')}
      action={
        <Confirm>
          <ConfirmTrigger
            confirm="deleteItem"
            variant="ghost"
            size="icon"
            className="size-11 text-muted-foreground"
            aria-label={t('items.delete.action')}
            onAct={() => {
              removeItem(item.id);
              leave();
            }}
          >
            <Trash2Icon className="size-5" aria-hidden />
          </ConfirmTrigger>
          <ConfirmSheet
            title={t('items.delete.ask')}
            description={t('items.delete.note', { name: item.name })}
            keepLabel={t('common.keepIt')}
            actLabel={t('common.delete')}
            destructive
            onAct={() => {
              removeItem(item.id);
              leave();
            }}
          />
        </Confirm>
      }
    >
      <article className="relative mx-auto flex w-full max-w-xl flex-col gap-3 px-4 py-5">
        <h2 className="font-heading text-2xl font-semibold text-balance">{item.name}</h2>
        {item.note && <p className="whitespace-pre-wrap text-muted-foreground">{item.note}</p>}
        <p className="text-sm text-muted-foreground">
          {t('items.detail.added', {
            date: new Date(item.createdAt).toLocaleDateString(i18n.language, {
              dateStyle: 'medium',
            }),
          })}
        </p>
        {/* New information is laid over the screen, not inserted into it: a line added above
            the buttons would push them down under the thumb. */}
        {said && (
          <p
            role="status"
            className="absolute top-3 right-4 flex animate-in items-center gap-1.5 rounded-full bg-success px-3 py-1 text-sm font-semibold text-success-foreground duration-200 fade-in motion-reduce:animate-none"
          >
            <CheckIcon className="size-4" aria-hidden />
            {t('items.detail.marked')}
          </p>
        )}
      </article>
      <ActionBar>
        {/* Two states share one grid cell: both are always rendered, so the cell is as tall as
            the taller one and nothing moves when they swap. The hidden one is faded and inert,
            not `invisible`: Button's `transition-all` would animate the inherited visibility
            too, and refuse focus for the length of that transition. */}
        <div className="grid grid-cols-[minmax(0,1fr)]">
          <div
            className={`transition-opacity duration-150 [grid-area:1/1] motion-reduce:transition-none ${item.done ? 'opacity-0' : ''}`}
            inert={item.done}
          >
            <BigButton ref={markRef} onClick={() => mark(true)}>
              {t('items.detail.markDone')}
            </BigButton>
          </div>
          {/* a finished state says what comes next: back to the list, first, or undo */}
          <div
            className={`flex gap-2 transition-opacity duration-150 [grid-area:1/1] motion-reduce:transition-none ${item.done ? '' : 'opacity-0'}`}
            inert={!item.done}
          >
            <BigButton variant="outline" className="flex-1" onClick={() => mark(false)}>
              {t('items.detail.markOpen')}
            </BigButton>
            {/* The way out, not a link to the list: a link would add a history entry, so Back
                came back here, and would open the list without its sort and filter. */}
            <BigButton ref={backRef} className="flex-1" onClick={leave}>
              {t('items.detail.back')}
            </BigButton>
          </div>
        </div>
      </ActionBar>
    </SubScreen>
  );
}

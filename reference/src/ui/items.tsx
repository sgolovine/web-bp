import { Link } from '@tanstack/react-router';
import { cn } from 'cn';
import { ChevronRightIcon, CircleCheckIcon, CircleIcon, Trash2Icon } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { listItems } from '../store/items';
import type { ItemFilter, ItemSort } from '../store/types/items';
import { ActionBar } from './action-bar';
import { BigButton } from './big-button';
import { TAP_AREA, TAP_TARGET } from './const/tap-target';
import { ScreenActions } from './screen-actions';
import type { ScreenAction } from './types/screen-actions';
import { useApp } from './use-app';

/**
 * Items, a hub with a list that fills the screen. A full-height page: the count row and the
 * action bar keep their size (`shrink-0`) and the list takes what is left (`min-h-0 flex-1`)
 * and scrolls on its own. No height is written down anywhere: the shell gives the page the
 * space between its bars (see `App`), and flexbox shares it out.
 */
export function Items({
  sort,
  show,
  onSortChange,
  onShowChange,
}: {
  sort: ItemSort;
  show: ItemFilter;
  onSortChange(sort: ItemSort): void;
  onShowChange(show: ItemFilter): void;
}) {
  const { t } = useTranslation();
  const { items, removeDone } = useApp();
  const shown = useMemo(() => listItems(items, sort, show), [items, sort, show]);
  const done = items.filter((item) => item.done).length;

  // The screen's secondary actions, listed once: a menu on phones, a toolbar from md up.
  const actions: ScreenAction[] = [
    {
      kind: 'choice',
      id: 'sort',
      label: t('items.sort.label'),
      value: sort,
      options: [
        { value: 'newest', label: t('items.sort.newest') },
        { value: 'name', label: t('items.sort.name') },
      ],
      onChoose: (value) => onSortChange(value === 'name' ? 'name' : 'newest'),
    },
    {
      kind: 'choice',
      id: 'show',
      label: t('items.show.label'),
      value: show,
      options: [
        { value: 'all', label: t('items.show.all') },
        { value: 'open', label: t('items.show.open') },
        { value: 'done', label: t('items.show.done') },
      ],
      onChoose: (value) => onShowChange(value === 'open' || value === 'done' ? value : 'all'),
    },
    {
      kind: 'command',
      id: 'delete-done',
      label: t('items.deleteDone.action'),
      icon: Trash2Icon,
      disabledNote: done === 0 ? t('items.deleteDone.none') : undefined,
      confirm: {
        id: 'deleteDone',
        title: t('items.deleteDone.ask', { count: done }),
        description: t('items.deleteDone.note'),
        keepLabel: t('common.keepThem'),
        actLabel: t('common.delete'),
      },
      onAct: removeDone,
    },
  ];

  return (
    <div data-slot="full-height-page" className="flex min-h-0 flex-1 flex-col">
      {/* one height whatever it holds, and it fits one line at 375px */}
      <div className="mx-auto flex h-14 w-full max-w-3xl shrink-0 items-center gap-2 px-4">
        <p className="min-w-0 truncate text-sm text-muted-foreground tabular-nums">
          {t('items.count', { count: shown.length })}
        </p>
        {/* It comes and goes with the filter, so it keeps its room: always in the layout, faded
            and inert while there is nothing to clear. */}
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            TAP_AREA,
            'transition-opacity motion-reduce:transition-none',
            show === 'all' && 'opacity-0',
          )}
          inert={show === 'all'}
          onClick={() => onShowChange('all')}
        >
          {t('items.show.clear')}
        </Button>
        <div className="ml-auto shrink-0">
          <ScreenActions label={t('items.options')} actions={actions} />
        </div>
      </div>
      {shown.length === 0 ? (
        // an empty state says what comes next
        <p className="min-h-0 flex-1 px-4 pt-10 text-center text-balance text-muted-foreground">
          {items.length === 0 ? t('items.empty') : t('items.emptyFilter')}
        </p>
      ) : (
        <ul
          // The list scrolls, not the page, so it carries an id of its own: the router restores
          // its position on the way back from an item.
          data-scroll-restoration-id="items"
          // the gutter is always there: a scrollbar that appears later would narrow the rows
          className="mx-auto min-h-0 w-full max-w-3xl flex-1 divide-y overflow-y-auto overscroll-contain border-y [scrollbar-gutter:stable]"
        >
          {shown.map((item) => {
            const status = item.done ? t('items.done') : t('items.open');
            return (
              <li key={item.id}>
                <Link
                  to="/items/$itemId"
                  params={{ itemId: item.id }}
                  // a row is a control: a long press must not open the link's preview
                  className={`flex min-h-14 items-center gap-3 px-4 py-2 transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-accent ${TAP_TARGET}`}
                >
                  {item.done ? (
                    <CircleCheckIcon className="size-5 shrink-0 text-success" aria-hidden />
                  ) : (
                    <CircleIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">{item.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {item.note ? t('items.statusNote', { status, note: item.note }) : status}
                    </span>
                  </span>
                  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <ActionBar>
        <BigButton render={<Link to="/items/new" />}>{t('items.new.title')}</BigButton>
      </ActionBar>
    </div>
  );
}

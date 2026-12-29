import { Link } from '@tanstack/react-router';
import { CircleCheckIcon, ListTodoIcon, PaletteIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { openCount } from '../store/items';
import { ActionBar } from './action-bar';
import { BigButton } from './big-button';
import { InstallHint } from './install-hint';
import { HubLink, HubLinks } from './rows';
import { useApp } from './use-app';
import { useAppearanceWords } from './use-appearance';

/**
 * Home, a hub: one line on where things stand, links that say what is happening behind them,
 * and the action a user comes for most often at the bottom, in thumb reach.
 */
export function Home() {
  const { t } = useTranslation();
  const { items } = useApp();
  const open = openCount(items);
  const done = items.length - open;
  const appearance = useAppearanceWords();
  return (
    <>
      <div className="flex flex-col gap-4 pt-4">
        <InstallHint />
        {/* one line, not a paragraph: what is there, or what to do first */}
        <p className="mx-auto w-full max-w-xl px-4 text-lg font-semibold text-balance">
          {items.length === 0 ? t('home.empty') : t('home.status', { count: open })}
        </p>
        <HubLinks label={t('home.links')}>
          <HubLink
            to="/items"
            search={{ show: 'open' }}
            icon={ListTodoIcon}
            label={t('home.open')}
            status={t('home.openStatus', { count: open })}
            needsYou={open > 0}
          />
          <HubLink
            to="/items"
            search={{ show: 'done' }}
            icon={CircleCheckIcon}
            label={t('home.done')}
            status={t('home.doneStatus', { count: done })}
          />
          <HubLink
            to="/menu/appearance"
            icon={PaletteIcon}
            label={t('menu.appearance.title')}
            status={appearance}
          />
        </HubLinks>
      </div>
      <ActionBar>
        <BigButton render={<Link to="/items/new" />}>{t('items.new.title')}</BigButton>
      </ActionBar>
    </>
  );
}

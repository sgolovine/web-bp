import { Outlet, useLocation } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  addItem,
  loadItems,
  openCount,
  removeDone,
  removeItem,
  replaceItems,
  setDone,
} from '../store/items';
import { loadSettings, setConfirm, setDevTools, setLanguage } from '../store/settings';
import { requestPersistentStorage } from '../store/util/persist';
import { AppContext } from './app-context';
import { APP_NAME } from './const/app-name';
import { DESKTOP } from './const/media';
import { SectionMenu, SectionNav } from './section-nav';
import type { AppState } from './types/app';
import { useFullScreenTask } from './use-full-screen';
import { useLanguageSwitch } from './use-language-switch';
import { useMediaQuery } from './use-media-query';
import { useSaveFailed } from './use-save-failed';
import { useSystemLanguage } from './use-system-language';
import { isBelowSection, sectionOfPath, sectionTitle } from './util/sections';

/**
 * The app shell, around every section: it owns the saves and shares them with the routes
 * (`useApp`), and draws the header and the bottom bar or, from md up, the menu button.
 *
 * The page scrolls, not a container: the router restores the position by itself and a tap on
 * the iOS status bar scrolls to the top. The bars are out of the flow (`sticky` and `fixed`)
 * and the content is padded by what they cover.
 */
export function App() {
  const { t } = useTranslation();
  const desktop = useMediaQuery(DESKTOP);
  const pathname = useLocation({ select: (location) => location.pathname });
  const fullScreen = useFullScreenTask();
  const [settings, setSettings] = useState(loadSettings);
  const [items, setItems] = useState(loadItems);
  // Called once the language is on screen, with the settings as they are then. Not with what
  // storage holds (`loadSettings()`): after a save that failed, that is older than what the app
  // has in memory, and the switch would throw those changes away.
  const language = useLanguageSwitch(settings.language, (choice) =>
    setSettings(setLanguage(settings, choice)),
  );
  useSystemLanguage(settings.language === 'system' && !language.pending);
  useSaveFailed();

  // Each action hands the current save to its store function, which saves the next and returns
  // it. Not inside a state updater: React may run one twice, and a store function writes.
  const app: AppState = {
    settings,
    items,
    language,
    setConfirm: (id, on) => setSettings(setConfirm(settings, id, on)),
    setDevTools: (on) => setSettings(setDevTools(settings, on)),
    addItem: (draft) => {
      setItems(addItem(items, draft));
      // now there is something worth keeping: ask the browser not to evict it
      void requestPersistentStorage();
    },
    setDone: (id, done) => setItems(setDone(items, id, done)),
    removeItem: (id) => setItems(removeItem(items, id)),
    removeDone: () => setItems(removeDone(items)),
    replaceItems: (next) => setItems(replaceItems(next)),
  };

  const section = sectionOfPath(pathname);
  const below = isBelowSection(pathname);
  const counts = { items: openCount(items) };
  // a screen below a section has its own h1, in its `ScreenHeader`
  const AppTitle = below ? 'p' : 'h1';

  return (
    <AppContext value={app}>
      <div
        data-full-screen={fullScreen || undefined}
        // As tall as the screen, and no taller when a full-height page is inside: then the page's
        // own list scrolls, in the space the bars leave. A full-screen task has no bottom bar.
        className="flex min-h-dvh flex-col has-data-[slot=full-height-page]:h-dvh data-full-screen:[--bottom-nav-space:0px]"
      >
        {!fullScreen && (
          <header
            data-below={below || undefined}
            // On phones a screen below a section shows its `ScreenHeader` in this one's place.
            // Like the bottom bar, it reaches the screen's side edges: the negative margins take
            // it out of the body's side padding and its own padding takes the safe areas in, so
            // its line runs on beside the notch of a phone on its side. Seen with the insets
            // emulated in Chromium, never on a phone.
            className="sticky top-0 z-20 -mr-[env(safe-area-inset-right)] -ml-[env(safe-area-inset-left)] flex shrink-0 items-baseline gap-3 border-b bg-background pt-[max(0.75rem,env(safe-area-inset-top))] pr-[calc(1rem+env(safe-area-inset-right))] pb-3 pl-[calc(1rem+env(safe-area-inset-left))] max-md:data-below:hidden md:pr-[calc(1.25rem+env(safe-area-inset-right))] md:pl-[calc(1.25rem+env(safe-area-inset-left))]"
          >
            {desktop && <SectionMenu counts={counts} />}
            <AppTitle className="font-heading text-2xl font-semibold text-primary">
              {APP_NAME}
            </AppTitle>
            <p className="text-sm text-muted-foreground">{sectionTitle(t, section, desktop)}</p>
          </header>
        )}

        {/* padded by what the bottom bar covers, so the last row is never under it */}
        <main className="flex min-h-0 flex-1 flex-col pb-(--bottom-nav-space)">
          <Outlet />
        </main>

        {!fullScreen && <SectionNav counts={counts} />}
      </div>
    </AppContext>
  );
}

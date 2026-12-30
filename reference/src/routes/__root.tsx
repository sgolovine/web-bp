import {
  ClientOnly,
  createRootRoute,
  HeadContent,
  Navigate,
  Outlet,
  Scripts,
} from '@tanstack/react-router';
import { Preferences } from '@ui-sdk/react/preferences';
import { type ReactNode, useEffect, useState } from 'react';
import { Toaster } from '@/components/ui/toast';
import { registerServiceWorker } from '@/pwa';
import { APPEARANCE_PREFERENCES } from '@/store/appearance';
import { ensureStorage } from '@/store/util/ensure-storage';
import { DEFAULT_THEME_ID, THEMES } from '@/themes/registry';
import { themesCss } from '@/themes/util/css';
import { themeColorHex } from '@/themes/util/theme-color';
import { APP_NAME } from '@/ui/const/app-name';
import { FirstVisit } from '@/ui/first-visit';
import { ThemeColorMeta } from '@/ui/theme-color-meta';
import { Translated } from '@/ui/translated';
import { OfferUpdateContext } from '@/ui/update-context';
import { UpdatePrompt } from '@/ui/update-prompt';
import { WhatsNew } from '@/ui/whats-new';
import type { PendingUpdate } from '@/update/types';
import appCss from '../css/index.css?url';

// Before anything renders, so before every read of a save but one: the files imported above
// load first, and the language gate reads the settings as it loads. That read goes through
// `readJson`, which catches. In the browser only: the build renders the shell in Node.
if (typeof window !== 'undefined') {
  ensureStorage(window);
}

/** The update for a page without a service worker: a reload gets the new version. */
const RELOAD: PendingUpdate = { accept: () => window.location.reload() };

/** Every theme's colors, inlined in the head so they are there at the first paint. */
const THEMES_CSS = themesCss(THEMES, DEFAULT_THEME_ID);

const DEFAULT_THEME = THEMES.find((theme) => theme.id === DEFAULT_THEME_ID) ?? THEMES[0];

/**
 * The document shell. The SPA build renders it once in Node into dist/client/index.html, so
 * nothing here may touch browser APIs during render: no `window`, no `localStorage`, no
 * `matchMedia`. Everything that needs them is below `ClientOnly`.
 */
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      // viewport-fit=cover: draw under the notch and the home indicator, and pad with
      // env(safe-area-inset-*) where it matters. No user-scalable=no: pinch zoom stays.
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'description', content: 'A small app that carries the patterns of web-bp.' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      // Must stay opaque (`default` or `black`). With `black-translucent` an installed iOS app
      // gets a viewport short by the top safe area: a gap that tall appears under the bottom
      // bar. iOS reads this when the app is installed, so a change needs a reinstall to show.
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      { name: 'apple-mobile-web-app-title', content: APP_NAME },
      { title: APP_NAME },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      // the PNG is for browsers that take no SVG icon; the others pick the SVG, listed last
      { rel: 'icon', href: '/pwa-192x192.png', type: 'image/png', sizes: '192x192' },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
    ],
    styles: [{ children: THEMES_CSS }],
  }),
  shellComponent: RootDocument,
  component: Root,
  // The host serves the app for every path; one the app doesn't know goes Home.
  notFoundComponent: () => <Navigate to="/" replace />,
});

function Root() {
  // A new object for each new version that has downloaded, never the same one changed: the
  // prompt looks again when the object changes, and a second deploy must look new to it.
  const [update, setUpdate] = useState<PendingUpdate | null>(null);
  // how often the user looked for an update and got one: each opens the sheet at once
  const [asked, setAsked] = useState(0);
  const offered = update ?? (asked > 0 ? RELOAD : null);
  // the news of the version that is in comes before the offer of the next one
  const [caughtUp, setCaughtUp] = useState(false);
  // Browser only, once: the root route never unmounts, and the dev server (where StrictMode
  // runs effects twice) registers no worker. It saves nothing, so it may run under the
  // first-visit page: a version found there waits for the app.
  useEffect(() => {
    const controller = new AbortController();
    void registerServiceWorker({
      signal: controller.signal,
      onUpdate: (accept) => setUpdate({ accept }),
    });
    return () => controller.abort();
  }, []);

  return (
    <>
      {/* The routes render in the browser only, after hydration: they read the saves from
          localStorage while they render, and the prerendered shell has no route content, so
          the first client render must have none either. The gates, outermost first: storage
          (above, as this file loads), the language, the first visit. */}
      <ClientOnly>
        <Translated>
          <FirstVisit>
            <OfferUpdateContext value={() => setAsked((times) => times + 1)}>
              <Outlet />
            </OfferUpdateContext>
            {/* Both inside the first-visit gate: they must not cover that page, and WhatsNew
                saves a key, which under that page would make this a browser that has used
                the app. Both wait for a quiet moment before they open anything. Neither is a
                lazy chunk: an update is offered when the host has the next build and no longer
                this one's files, so a chunk asked for then may not be there. */}
            <WhatsNew onDone={() => setCaughtUp(true)} />
            {offered && caughtUp && <UpdatePrompt update={offered} asked={asked} />}
          </FirstVisit>
          {/* on phones, above the bottom bar */}
          <Toaster className="bottom-[calc(var(--bottom-nav-space)+0.75rem)] md:bottom-4" />
        </Translated>
        <ThemeColorMeta />
      </ClientOnly>
    </>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // The Preferences script sets data-color-scheme and data-theme on <html> from localStorage
    // before React hydrates, so React must not warn about them.
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Not in head(): it keeps one meta per name. The default theme's backgrounds, until
            ThemeColorMeta sets the chosen theme and mode. */}
        <meta
          name="theme-color"
          content={themeColorHex(DEFAULT_THEME, 'light')}
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content={themeColorHex(DEFAULT_THEME, 'dark')}
          media="(prefers-color-scheme: dark)"
        />
      </head>
      {/* dvh, never vh: on a phone 100vh is taller than the screen while the browser's bars show */}
      <body className="min-h-dvh">
        {/* first in the body: on the server it renders the inline script that puts the saved
            mode and theme on <html> before the first paint */}
        <Preferences preferences={APPEARANCE_PREFERENCES}>{children}</Preferences>
        <Scripts />
      </body>
    </html>
  );
}

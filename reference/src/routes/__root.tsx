import {
  ClientOnly,
  createRootRoute,
  HeadContent,
  Navigate,
  Outlet,
  Scripts,
} from '@tanstack/react-router';
import { Preferences } from '@ui-sdk/react/preferences';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/toast';
import { APPEARANCE_PREFERENCES } from '@/store/appearance';
import { ensureStorage } from '@/store/util/ensure-storage';
import { DEFAULT_THEME_ID, THEMES } from '@/themes/registry';
import { themesCss } from '@/themes/util/css';
import { themeColorHex } from '@/themes/util/theme-color';
import { APP_NAME } from '@/ui/const/app-name';
import { FirstVisit } from '@/ui/first-visit';
import { ThemeColorMeta } from '@/ui/theme-color-meta';
import { Translated } from '@/ui/translated';
import appCss from '../css/index.css?url';

// before anything reads a save; the build renders the shell in Node, which has no storage
if (typeof window !== 'undefined') {
  ensureStorage(window);
}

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
  return (
    <>
      {/* The routes render in the browser only, after hydration: they read the saves from
          localStorage while they render, and the prerendered shell has no route content, so
          the first client render must have none either. The gates, outermost first: storage
          (above, as this file loads), the language, the first visit. */}
      <ClientOnly>
        <Translated>
          <FirstVisit>
            <Outlet />
            {/* PLACE(updates), prompt: the update prompt and the "what's new" notice mount
                here, inside the first-visit gate: they must not cover that page, or save
                anything under it. */}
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

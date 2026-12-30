# The app shell

## What it is and when you need it

The app shell is everything that must be right before any screen renders: the framework setup, the
HTML document, the gates in front of the routes, the route files, state in the URL, redirects, and
the decision about what scrolls.

Read this when you start a new app, add a route, put view state in the URL, move a screen, or see
one of these: a hydration error on load, a build that fails with "window is not defined", an
unknown URL that shows a blank or default page, a filter with a bad value that crashes a screen, a
scroll position lost on Back.

The apps are static sites. There is no server at runtime: the host (Cloudflare Pages) serves files,
and answers every unknown path with `index.html`. The framework is TanStack Start in SPA mode, which
builds exactly that.

Paths in this guide are under `reference/`, the model app. Take its files one pattern at a time,
the way the table under [Reference files](#reference-files) marks each. Never take its
`package.json` or lockfile: a copy carries old versions into your app (see `start-a-new-app.md`).

## The rules

1. **Build a static site with a prerendered shell named `index.html`.** SPA mode renders the root
   route once at build time and writes the result as a file. Its default name is `_shell.html`; set
   `prerender.outputPath` to `'/index.html'` so the host finds it at `/` and uses it for unknown
   paths.
2. **Nothing in the root route's render path touches a browser global.** No `window`, `document`,
   `localStorage`, `navigator` or `matchMedia`, in the component or in anything it imports and runs
   while rendering. The build renders the shell in Node, where they do not exist: the build fails,
   or worse, the shell differs from the first client render.
3. **Routes render in the browser only.** Wrap `<Outlet />` in `ClientOnly` in the root route.
   Routes read saves from `localStorage` while they render, and the prerendered shell has no route
   content, so the first client render must have none either. Without the wrapper React throws
   hydration errors (#418, #422) on load.
4. **Code that runs as a file loads and needs the browser sits behind
   `typeof window !== 'undefined'`.** Module-level code runs in Node during the build too.
5. **Three gates stand before the routes, outermost first: storage, language, first visit.** Each
   one protects the next: the language gate reads the settings save, and the first-visit gate
   decides by what is in storage. The order is load-bearing.
6. **Every screen is a route.** A link, Back and a reload must all land on the same screen. No
   screen lives in component state.
7. **A screen below a section is a sibling route file, `_app/<section>_.<screen>.tsx`.** The
   trailing underscore keeps the URL (`/items/new`) and takes the screen out of the section's
   component, so the hub does not wrap it and does not need an `<Outlet />`.
8. **A route says what it is; no list of paths says it for the route.** A full-screen task sets
   `staticData: { fullScreen: true }` and one module reads it. xcats kept three path lists for
   this, and each new screen had to be added to all three.
9. **An unknown path goes Home, from the root route's `notFoundComponent`.** The host serves the app
   for every path, so the app must answer for every path. Do not add a catch-all `$.tsx` route file
   (it is not needed: the root route already answers) and do not use `NotFoundRoute` (deprecated).
10. **View state that a link, Back or a reload should keep lives in validated search params.** A
    sort order, a filter, which part of a list is showing. A validator returns every key, with
    `undefined` for an invalid value and for a default. So a bad value falls back to the default
    and defaults stay out of the URL.
11. **Write search params through the same validator, and replace the history entry.** A change of
    filter is not a new place: Back must not step through every sort the user tried.
12. **A URL that ever shipped keeps working.** A moved screen leaves a redirect-only route behind; a
    renamed search param stays in the validator and is redirected. Both get a test. A bookmark, a
    shared link or an installed app's shortcut may hold the old address for years.
13. **The page scrolls, not a container.** The header is `sticky`, the bottom bar is `fixed`, and
    the content is padded by what the bar covers. The router then restores scroll by itself, and on
    iOS a tap on the status bar scrolls to the top. The owner chose this model over xcats' inner
    scrollers.
14. **A route that throws shows one plain error screen, set once on the router.**
    `defaultErrorComponent` in `src/router.tsx`: a few words and one "Reload" button. Without it a
    route that throws, or whose chunk did not load, leaves the router's own developer text or a
    blank page. The screen needs nothing that may be what broke: no app state, no route, no
    context, no lazy chunk, and no started i18next.

## How it works

### The build

`reference/vite.config.ts`:

```ts
plugins: [
  tailwindcss(),
  tanstackStart({ spa: { enabled: true, prerender: { outputPath: '/index.html' } } }),
  viteReact(),
],
```

Load-bearing:

- `spa.enabled: true`. The build makes a client bundle and a server bundle, then renders the root
  route once through the server bundle and writes the HTML into the client output.
- `prerender.outputPath: '/index.html'`. The file lands at `dist/client/index.html`. (`'/index'`
  gives the same file. The default is `/_shell.html`.)
- `tanstackStart()` comes before `viteReact()`. The Start skill in the package says so.
- `dist/client` is the whole site. `dist/server` is also produced and is never deployed.

Free to change: the port numbers. Not free: the `define` entry is how the app knows its version
(`releases-and-changelogs.md`), `chunkFileNames` names the language chunks for the service worker
(`pwa.md`), and `chunkSizeWarningLimit` is the first bundle's alarm (`performance.md`).

Three facts about the output that other guides depend on:

- The shell is written **after** the client build finishes. A build plugin that lists the client
  output during the client build never sees `index.html`. That is why the service worker is built by
  a script that runs after `vite build` (see `pwa.md`).
- The shell's inline bootstrap script differs on every build, so `index.html` changes on every
  build even when no source changed (see `updates.md`).
- The host must not find a `404.html` in the output. Cloudflare Pages serves `index.html` for
  unknown paths only when there is no `404.html` (see `ci-and-deploy.md`).

`vite preview` in a Start project starts Start's own Node server, which renders the app on the
server. That is not what the host does. To look at the build the way users get it, serve
`dist/client` with a static server that falls back to `index.html` for unknown paths. The
reference's `pnpm preview` is that: `wrangler pages dev dist/client`, which serves the folder the
way Cloudflare Pages does (see `ci-and-deploy.md`). The dev server (`vite dev`) also differs in one
way that matters for tests: it answers an unknown path with HTTP 404 before the app redirects,
where the host answers 200. Never assert on that status.

Vitest uses its own config without the Start plugin (`reference/vitest.config.ts`): unit tests do
not need the router's build step.

### The document: `src/routes/__root.tsx`

The root route has two components, and the difference matters.

- `shellComponent` is the document: `<html>`, `<head>`, `<body>`. It is prerendered.
- `component` is what goes inside the body. It is also on the render path of the prerender, so
  whatever it does with the browser is either below `ClientOnly` or in an effect, which the
  prerender does not run.

What the document does, in order, and why each piece is where it is:

| Piece | Why it is there |
| --- | --- |
| `head()` with `meta`, `links`, `styles` | The router writes these into the prerendered HTML, so the first paint has the viewport tag, the stylesheet link and the theme colors. The tags themselves are explained in `mobile-and-ios.md`. |
| `import appCss from '../css/index.css?url'` and `{ rel: 'stylesheet', href: appCss }` | The stylesheet is a `<link>` in the prerendered head. Importing the CSS for its side effect would style the page only after the script ran. |
| `<html lang="en" suppressHydrationWarning>` | An inline script sets `data-color-scheme` and `data-theme` on `<html>` before React hydrates. Without the flag React warns about attributes it did not render. |
| Two `<meta name="theme-color">` tags written as JSX after `<HeadContent />` | `head()` keeps one meta per `name`. Two tags with different `media` cannot go through it. |
| `<body className="min-h-dvh">` | `dvh`, never `vh` (see `mobile-and-ios.md`). |
| `<Preferences>` first in the body | On the server it renders the inline script that applies the saved mode and theme before the first paint (see `styling-and-themes.md`). |
| `<Scripts />` last | The router's bootstrap. |

`head()` runs during the prerender, so the values in it must be constants or computed from
constants: the app name, the default theme's CSS. Anything per user (the chosen theme's
`theme-color`, the document language) is set later from a component below `ClientOnly`.

### The gates

The body of the root route, outermost first (`Root` in `reference/src/routes/__root.tsx`):

1. **Storage.** `ensureStorage(window)` runs as the root route's file loads, behind the
   `typeof window` check. Where the browser blocks storage (cookies turned off for the site), even
   reading `window.localStorage` throws, and the app could not start. The function then defines an
   in-memory `localStorage`, and the app works until the page closes. It runs before anything
   renders. It does not run before every file loads: the root route's imports load first, and the
   language gate reads the settings as its file loads, through `readJson`, which never throws
   ([state-and-storage.md](state-and-storage.md), "When storage is blocked").
2. **`ClientOnly`.** Nothing below renders in Node or in the first client render.
3. **Language: `Translated`.** i18next starts as that file loads. English is bundled, so an English
   user is never held up. Another language is a chunk; the gate renders nothing until it is in, so
   English never flashes first. It also sets `lang` and `dir` on `<html>`, because the shell was
   prerendered as English (see `i18n.md`).
4. **First visit: `FirstVisit`.** A browser with no key of the app in `localStorage`, that is not
   the installed app, gets the first-visit page in place of the routes, on any URL, until the user
   presses Start. The app must not mount under it: anything that saves would make this a browser
   that has used the app (see `pwa.md`).
5. **The routes: `<Outlet />`.**

Three things sit beside the gates and their position is deliberate:

- The toast region is inside the language gate (its labels are translated) and outside the
  first-visit gate.
- Anything that can appear on its own over the app, like the update prompt, mounts inside the
  first-visit gate, so it can never cover that page or save under it (see `updates.md`).
- The service worker is registered from the root component, in an effect, outside every gate. It
  saves nothing, so it may run under the first-visit page (see `pwa.md`).

A hook that reads the browser at render time, like `useMediaQuery`
(`reference/src/ui/use-media-query.ts`), has no server snapshot on purpose. It only works below
`ClientOnly`, and in return it is right on the first paint with no flash of the wrong layout.

### Route files

```
src/routes/
  __root.tsx                 the document, the gates, unknown paths
  _app.tsx                   pathless layout: renders the shell component, App
  _app/
    index.tsx                /                    a section (hub)
    items.tsx                /items               a section, with search params
    items_.$itemId.tsx       /items/$itemId       a screen below Items
    items_.new.tsx           /items/new           a full-screen task
    menu.tsx                 /menu                a section
    menu_.appearance.tsx     /menu/appearance     a screen below the Menu
    menu_.theme.tsx          /menu/theme          redirect only: the screen moved
```

- `_app.tsx` starts with an underscore, so it adds nothing to the URL. Its component is `App`
  (`reference/src/ui/app.tsx`), which draws the header and the bottom bar around `<Outlet />` and
  owns the saves, so they survive moving between sections (see `state-and-storage.md`).
- `items_.new.tsx`: the underscore after `items` means "below Items in the URL, not inside the
  Items component". Without it the file would be a child of `items.tsx` and render inside it.
- A route file is thin: it reads params and search, checks guards, and renders one component from
  `src/ui/`. Screens are not written in route files.
- `src/routeTree.gen.ts` is generated by the plugin and committed. Never edit it. It is written by
  the dev server or by `vite build`, so a new route file is a type error ("not assignable to
  parameter of type 'keyof FileRoutesByPath'") until one of them has run. The reference's
  `pnpm build` type-checks first and stops on that error: run `pnpm dev` once, or
  `pnpm exec vite build`.
- Route files follow the router's naming, so they are the one exception to the kebab-case file name
  rule (see `code-style.md`).

### A route that describes itself: `staticData`

`reference/src/routes/_app/items_.new.tsx`:

```ts
export const Route = createFileRoute('/_app/items_/new')({
  staticData: { fullScreen: true },
  component: NewItem,
});
```

The flag is typed once, in `reference/src/router.tsx`, by extending the router's
`StaticDataRouteOption` interface. One file reads it, `reference/src/ui/use-full-screen.ts`:
`useFullScreenTask` during a render, with `useMatches`, and a second hook beside it for code that
asks later. The shell uses the first to draw no header and no bottom bar. Anything that must not
interrupt a task, like the update prompt, asks the same file.

Load-bearing: one place reads the flag. If you find yourself writing a list of paths, or
`pathname.startsWith(...)`, to decide how the shell looks, add a flag to `staticData` instead. The
shell does derive two things from the path, the section a screen belongs to and whether the screen
is below a section, in `reference/src/ui/util/sections.ts`. Both come from the sections table, not
from a list of screens (see `navigation.md`).

### Search params

The worked example is the Items list: `?sort=name` and `?show=open`.

The validator (`reference/src/ui/util/search.ts`) is a plain function. No schema library: a small
app does not need one.

```ts
export function validateItemsSearch(search: Record<string, unknown>): ItemsSearch {
  return {
    sort: search.sort === 'name' ? 'name' : undefined,
    show: isShown(search.show) ? search.show : undefined,
    filter: isShown(search.filter) ? search.filter : undefined,
  };
}
```

Load-bearing:

- **Every key is returned, even as `undefined`.** The router merges the validator's result over the
  raw search. A key the validator leaves out keeps its raw value, so `?sort=banana` would reach the
  component as `'banana'`.
- **A default is `undefined`.** The route applies it when reading: `search.sort ?? 'newest'`. The
  URL of the default view has no query string.
- **Writes go through the validator**, in the route file (`reference/src/routes/_app/items.tsx`):

  ```ts
  navigate({
    search: (previous) => validateItemsSearch({ ...previous, ...patch }),
    replace: true,
    resetScroll: false,
  });
  ```

  `replace: true`: a change of view replaces the history entry. `resetScroll: false`: the list is
  the same list, so it must not jump to the top. Opening a detail screen is a normal navigation and
  pushes an entry.
- The screen component takes values and callbacks (`sort`, `onSortChange`), not the router. Only
  the route file knows the state is in the URL.

What belongs in the URL, in storage and in component state is in `state-and-storage.md`.

### Redirects

Five kinds, each with its place.

| Case | Where | Reference |
| --- | --- | --- |
| Unknown path | `notFoundComponent: () => <Navigate to="/" replace />` on the root route | `src/routes/__root.tsx` |
| A screen moved | A route file at the old path with only `beforeLoad: () => { throw redirect({ to, replace: true }) }` | `src/routes/_app/menu_.theme.tsx` |
| A search param was renamed | The old name stays in the validator; `beforeLoad` redirects to the new one | `src/routes/_app/items.tsx`, `movedItemsSearch` in `src/ui/util/search.ts` |
| `/`, when the first section has a path of its own | A route file at `/` with only that `beforeLoad` | `navigation.md`, "When the first section has screens below it"; the reference's Home is at `/` and has no such route |
| A screen that needs a condition | `beforeLoad` checks and throws a redirect | `src/ui/util/require-dev-tools.ts`, `src/routes/_app/menu_.language.tsx` |
| The thing a URL names is gone | The route component renders `<Navigate to="/items" replace />` | `src/routes/_app/items_.$itemId.tsx` |

Load-bearing:

- **Every redirect uses `replace: true`.** Otherwise Back lands on the old address and bounces
  forward again, and the user cannot leave.
- **The old search param must stay in the validator.** Validation runs before `beforeLoad`, and
  the guard then gets the old key checked and in the search's type, like any other. In xcats the
  validator did not return it, the redirect never saw it, and the old link silently showed the
  default view. The installed router (1.172.1) merges the validator's result over the raw search,
  as said above, so there a key left out would reach the guard raw and outside the type. Do not
  build on either: name the key.
- **A guard that reads a save checks `typeof window` first.** The dev server matches routes in
  Node, which has no save; the browser runs the guard again. A guard reads the save directly
  (`loadSettings()`), because `beforeLoad` runs outside the component that shares the settings.
- **Each moved address has a test** (`reference/src/ui/__tests__/moved-screens.test.ts`), so nobody
  deletes the redirect as dead code.

### When a route throws

`reference/src/router.tsx` sets `defaultErrorComponent: ErrorScreen`. The router wraps every route
that has an error component in its own boundary, and a route with none of its own takes the
default. So one line covers every route, the root route too, and where the screen shows follows
from what threw:

| What threw | What the user sees |
| --- | --- |
| A screen (`/items`), while rendering or because its chunk did not load | The error screen between the app's bars. The header and the section links still work |
| The shell (`App`, the `_app` layout) | The error screen in place of the whole app. Toasts still show |
| Something in the root route (a gate, the first-visit page, the update prompt) | The error screen alone in the document. The stylesheet and the theme are still there, because `shellComponent` is outside the boundary |

A chunk that did not load gets one try more before that. The router reloads the page by itself,
once for each file (it keeps a mark in `sessionStorage`), and the error screen shows only when the
file is still missing after the reload. This is read from the router's source
(`lazyRouteComponent`, 1.172.1) and was not tried.

`ErrorScreen` (`reference/src/ui/error-screen.tsx`) is built for the third row, which is the
hardest:

- **It is in the first bundle.** `src/router.tsx` imports it, and the entry imports the router. A
  route's own `errorComponent` would sit in that route's chunk, and a chunk that did not load is
  one of the failures this screen is for.
- **It reads nothing from the app.** No `useApp()`, no router hook, no context. A test renders it
  with nothing around it (`src/ui/__tests__/error-screen.test.ts`), so the first hook someone adds
  fails there.
- **Its texts do not need the language gate.** `errorText` (`src/ui/util/error-text.ts`) asks
  i18next when it has started, and otherwise reads the English file, which is in the first bundle.
  So a user whose language was still loading reads the screen in English. This is the one
  component that does not call `useTranslation()`; see [i18n.md](i18n.md).
- **The button reloads the page** (`window.location.reload()`), not the route. A reload fetches
  `index.html` again, so after a deploy it gets the new files. The router's own retry
  (`router.invalidate()`) asks for the same chunk again and fails the same way.
- **It shows no error text.** The message of an exception is for a developer; the browser's
  console has it, with the stack.

The boundary resets when the user goes to another screen, so in the first row a tap on a section
link leaves the error behind.

Load-bearing: the option is on the router, and the component imports only `BigButton` and its
texts. Free to change: the words, the layout, and adding a second action if an app has somewhere
better to send the user.

Checked in Chromium at 375px and 1280px, light and dark, by making a list, a media query and an
effect throw, and in the built app by failing the request for a route's chunk: the three rows
above, English before the language was in, Portuguese after, and the screen back after Reload once
the chunk could load. When the root route throws on load, React builds the screen twice (it gives
up on the prerendered shell and renders again); it looks the same both times.

### Scroll

`reference/src/router.tsx` creates the router with `scrollRestoration: true`. That is the whole
setup when the page scrolls: the router saves the window's position per history entry and restores
it on Back and on reload. (The `<ScrollRestoration />` component is the old form; do not add it.)

The shell that makes "the page scrolls" true is in `reference/src/ui/app.tsx`:

- The root `div` is `flex min-h-dvh flex-col`. It is at least as tall as the screen and grows with
  its content.
- The header is `sticky top-0`. The bottom bar is `fixed`.
- `<main>` is `flex min-h-0 flex-1 flex-col pb-(--bottom-nav-space)`. The variable is everything the
  bar covers; it is defined once in `reference/src/css/index.css` (see `navigation.md`).

A screen whose list should fill the screen and scroll on its own is the one exception, the
full-height page (see `screens.md`). Its list names itself with `data-scroll-restoration-id`, and
the router restores it too. The id must be unique in the app.

Why not inner scrollers everywhere, as xcats had: each section there was its own scroll container.
It needed a custom restoration key, a wrapper component, and a loop that kept re-applying the saved
position for two seconds while the content laid out. It also lost the iOS tap on the status bar,
which scrolls the document and not a container inside it. All of that goes away when the page
scrolls.

What the page-scroll model costs: the document rubber-bands at its ends and the browser's
pull-to-refresh stays on in a browser tab. The reference app sets no `overscroll-behavior` on
`html` or `body` for that reason; `overscroll-contain` appears only on sheets and on the
full-height page's list.

### Leaving a screen

Every way out of a screen below a section goes through `useLeave`
(`reference/src/ui/use-leave.ts`): history back when the router can go back, otherwise a
`replace` navigation to the section. The second case is a screen opened from a link, in a new tab
or from a bookmark, where there is no entry of the app to go back to. `screens.md` covers the
screens that use it.

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `vite.config.ts` | Not taken: the scaffold wrote yours | The SPA mode option and the plugin order |
| `src/router.tsx` | Not taken: the scaffold wrote yours | `scrollRestoration`, `defaultErrorComponent`, the `staticData` type |
| `src/routes/__root.tsx` | Not taken: the scaffold wrote yours | The document, `head()`, the gates, `notFoundComponent`. Built up by step: [start-a-new-app.md](start-a-new-app.md#what-each-step-adds) |
| `src/routeTree.gen.ts` | Not taken: the router plugin writes it | Nothing. Never edit it |
| `src/ui/const/app-name.ts` | Changed: the name | `APP_NAME`, the one place the name is in code |
| `src/ui/error-screen.tsx`, `src/ui/util/error-text.ts`, `src/ui/const/error.ts` | As it is | The error screen and its texts, which work before i18next starts |
| `src/routes/_app.tsx` | As it is | The pathless layout |
| `src/routes/_app/index.tsx`, `src/routes/_app/items.tsx`, `src/routes/_app/items_.$itemId.tsx`, `src/routes/_app/items_.new.tsx` | As a model | One route file of each kind: hub, search params, param in the path, full-screen task |
| `src/routes/_app/menu_.theme.tsx` | As a model | A redirect-only route, for a screen that moved |
| `src/ui/app.tsx` | As a model | The shell: header, `<main>`, bottom bar, the saves. Built up by step |
| `src/ui/use-full-screen.ts` | As it is | The one place that reads `staticData.fullScreen` |
| `src/ui/use-leave.ts` | As it is | The way out of a screen |
| `src/ui/util/search.ts`, `src/ui/types/search.ts` | As a model | The validator and the renamed param |
| `src/ui/util/require-dev-tools.ts` | As it is | A `beforeLoad` guard that reads a save |
| `src/ui/translated.tsx` | Changed: shorter with one language (`i18n.md`) | The language gate |
| `src/ui/first-visit.tsx`, `src/ui/util/first-visit.ts` | As it is | The first-visit gate |
| `src/store/util/ensure-storage.ts` | As it is | The storage gate |
| `src/ui/use-media-query.ts` | As it is | A browser hook with no server snapshot |
| `src/ui/__tests__/search.test.ts`, `src/ui/__tests__/moved-screens.test.ts` | As a model | The tests of rule 12 |
| `src/ui/__tests__/require-dev-tools.test.ts` | As it is | The guard's test |
| `src/ui/__tests__/first-visit.test.ts` | Changed: the key of a save of your own | The first-visit gate's test |
| `src/ui/__tests__/error-screen.test.ts` | Changed: with one language, without the two cases that switch it | The error screen's test |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| React errors #418 and #422 on load | The prerendered shell had no route content, and the first client render had some, because it read `localStorage` | Rule 3: routes inside `ClientOnly` |
| "Missing getServerSnapshot" from a media query hook under `vite preview` | The preview server rendered the app in Node | Rule 3, and do not use `vite preview` to judge the static site: the `preview` script runs `wrangler pages dev dist/client` |
| React error #418 on a direct load of a route other than `/` (lembrar) | One shell, prerendered for `/`, hydrated on every route, and it rendered navigation that depended on the location | Rule 3. If you ever prerender chrome, its first render must not depend on the location or the browser |
| After the move to Start, any path other than a known route showed the router's default not-found page | The old app rendered for every path; the router does not | Rule 9 |
| A filter param with an unknown value crashed a screen | The validator returned only valid keys, and the router merged the raw value back in | Rule 10: return every key |
| A link with a renamed param opened the default view | The validator dropped the old key before `beforeLoad` could redirect it | Rule 12: the old key stays in the validator |
| The app would not start where storage is blocked | Reading `localStorage` throws there | The storage gate |
| Scroll position lost, or restored and then lost again, in a section | The section was its own scroller and its content laid out after the router restored | Rule 13 |
| A new full-screen screen still showed the bottom bar | Its path was missing from one of three lists | Rule 8 |
| A route that threw had no screen of the app's to show (the reference app, found in review) | No `errorComponent` anywhere, so the router had no boundary for a route | Rule 14 |

## What to re-check because tools change

TanStack Start and Router release often. Last verified here: `@tanstack/react-start` 1.170.3,
`@tanstack/react-router` 1.172.1, December 2026.

- **Current versions and what changed:**

  ```sh
  npm view @tanstack/react-start version time.modified
  gh release list --repo TanStack/router --limit 10
  ```

- **The SPA mode options.** The option names (`spa.enabled`, `prerender.outputPath`) and the default
  shell name are the framework's to change. Read the current page:

  ```sh
  gh api repos/TanStack/router/contents/docs/start/framework/react/guide/spa-mode.md \
    -H "Accept: application/vnd.github.raw"
  ```

- **The docs that ship in the packages.** They match the installed version, so prefer them to
  memory:

  ```sh
  find node_modules/.pnpm -path '*@tanstack*' -name SKILL.md
  ```

  The Start skill is `node_modules/@tanstack/react-start/skills/react-start/SKILL.md`, the Router
  one `node_modules/@tanstack/react-router/skills/react-router/SKILL.md`. Search params, not-found
  handling and navigation each have a skill under `@tanstack/router-core`.
- **After the first build, look at the output:**

  ```sh
  ls dist/client/index.html        # the shell, under the name the host needs
  test ! -e dist/client/404.html   # the host would serve it instead of the app
  ```

  Open `dist/client/index.html`: the body should hold the inline preferences script and the
  router's scripts, and no screen content.
- **How the router picks an error component.** In 1.172 a route's boundary uses its own
  `errorComponent`, else the router's `defaultErrorComponent`, and a route with neither has no
  boundary. Read `skills/router-core/not-found-and-errors/SKILL.md` under `@tanstack/router-core`
  for the installed version, then make a screen throw in a browser and look.
- **Whether a merge still happens between validated and raw search.** If a future router version
  stops merging, returning every key is still correct, only no longer required.
  `reference/src/ui/__tests__/search.test.ts` tests the validator alone; check the behavior in a
  browser with a bad value in the URL.
- **`scrollRestoration`.** It is a router option today. Check the navigation skill in
  `@tanstack/router-core` for the current name of the option and of `data-scroll-restoration-id`.

## Where it came from

- TanStack Start in SPA mode: lembrar PR #21, xcats PR #36. xcats' form (all routes inside
  `ClientOnly`) is the one used here; lembrar prerendered its navigation and guarded it with
  `useHydrated` in a leaf component.
- Search param rules, the unknown-path redirect, the `ClientOnly` wrapper: xcats PR #36.
- The page-scroll model with a fixed bar: lembrar. xcats used inner scrollers; the owner chose
  lembrar's model for new apps.
- `staticData` in place of path lists: new in the reference app, written to fix what xcats had.
- The first-visit gate: xcats PR #116.

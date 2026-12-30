# Agent instructions

Starter is a small app that carries the patterns of web-bp: a mobile-first web app, installed from the browser, with everything saved on the device. Its code is meant to be read: a comment says why wherever the reason isn't plain from the code. Keep it that way.

## Building UI

All UI components are built on the [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/react`, `@ui-sdk/core`). Use it whenever you add or change a UI component; don't reach for another component library or hand-roll the behavior.

- **Start from shadcn/ui.** `components.json` sets the `ui-sdk` base, so shadcn components are UI SDK components with Tailwind styles. Add one with `pnpm exec shadcn add <name>`; it lands in `src/components/ui/`. Look before you overwrite one: `button.tsx` (the `xl` and `icon-xl` sizes, disabled styles), `alert-dialog.tsx` (a sheet on phones) and `drawer.tsx` carry local changes, and so do `dialog.tsx`, `accordion.tsx`, `select.tsx`, `switch.tsx` and `toast.tsx` (what they do with Reduce Motion on, and in `dialog.tsx` and `toast.tsx` the 44px targets of their small buttons), each with a comment. `badge.tsx` differs by one character: the `!` that shadcn writes after `[&>svg]:size-3` is gone, since it did nothing (see Styling). Don't spell the class with its `!` in this file: Tailwind reads the Markdown here too and would put the rule back into the stylesheet.
- **No shadcn component for it?** Use the UI SDK component directly from its entry (`import { Tabs } from "@ui-sdk/react/tabs"`), and if the UI SDK doesn't ship one either, build it from `@ui-sdk/core` behaviors.
- **Drawers are the exception: they use [vaul](https://vaul.emilkowal.ski/).** `src/components/ui/drawer.tsx` wraps it (a shadcn-style API: `Drawer`, `DrawerContent`, `DrawerClose asChild` and so on) and renders each drawer into a wrapper in the top layer, so it stacks with the UI SDK's dialogs. Use it for every drawer and bottom sheet, not the UI SDK drawer; put `data-vaul-no-drag` on anything inside that takes its own drags.
- **What a drawer opens renders inside its content**, and a drawer opened from a dialog inside that dialog's content, as `ScreenActions` does with its confirmation. Mounted apart they stack right and don't work: the dialog makes the drawer inert, or the drawer takes the dialog's presses. After any change to a dialog or the drawer, open both orders of the Layers bench on the dev tools page, Dialog first and Drawer first (`src/ui/dev-layers.tsx`).
- **Never hand-roll a widget role.** A `div` with `role="dialog"`, `"tablist"`, `"listbox"`, `"menu"`, `"switch"` and so on is a bug here: the UI SDK has that component.
- **A disabled button stays focusable** (`focusableWhenDisabled`), so the UI SDK marks it with `data-disabled` and `aria-disabled`, not `disabled`. Style it with `data-disabled:`; `disabled:` never applies.
- **Read the docs in the package, not from memory.** The UI SDK's skill is at `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md` and the docs for the installed version at `node_modules/@ui-sdk/react/docs/llms.txt` (an index; read only the pages you need). TanStack's are under `node_modules/@tanstack/react-router/skills/` and `node_modules/@tanstack/react-start/skills/`. `pnpm-workspace.yaml` keeps pnpm from linking them into the repo.

## Imports

Import from the source module directly. Don't add files that only re-export something: import `cn` from `'cn'` (`components.json` makes shadcn do the same). `@/` is `src/` (`paths` in `tsconfig.json`, which Vite and Vitest read). Imports are kept in Biome's order: `pnpm format` sorts them and `pnpm format:check` fails when they are not. A file that Node runs, which is `vite.config.ts` and everything under `scripts/`, writes the `.ts` in its relative imports (`./const.ts`); code under `src/` writes none.

## App shell

Starter runs on TanStack Start in SPA mode. `src/routes/__root.tsx` is the document shell (head tags, the stylesheet `src/css/index.css`, the theme colors, toasts); the build prerenders it in Node into `dist/client/index.html`, so it must not touch `window`, `document`, `localStorage` and the like while rendering. Routes render in the browser only (`ClientOnly` in the root route), behind three gates, outermost first: storage that works (`ensureStorage`, as the root route's file loads), the user's language loaded (`src/ui/translated.tsx`), and the first visit. The storage gate runs before anything renders, not before every file loads: a file that reads a save as it loads, as the language gate does, must read it through `readJson`, which never throws.

A browser that never used the app gets the first-visit page (`src/ui/landing/`) instead of all that, on any URL, until the user presses Start: `FirstVisit` (`src/ui/first-visit.tsx`) wraps the root route's content. It shows when `localStorage` has no `starter:` key and the page is not the installed app, so nothing on it, or running under it, may save such a key. The app must not mount there. It is a lazy chunk, so users past it never download it.

Each section is a route under the pathless layout `src/routes/_app.tsx`: `/` (Home), `/items` and `/menu`. Below them are the screens each section links to: `/items/$itemId`, `/menu/appearance`, `/menu/confirmations`, `/menu/language` and `/menu/info` (`SubScreen`: on phones its bar takes the app header's place, the bottom bar stays), and one full-screen task, `/items/new`, where `App` draws no header and no bottom bar. A route makes itself one with `staticData: { fullScreen: true }`, and `useFullScreenTask` (`src/ui/use-full-screen.ts`) is the one place that reads it: never keep a list of such paths. See Screens for when to use which. The layout renders `App` (`src/ui/app.tsx`), the shell around them: the header and the section links (`src/ui/section-nav.tsx`). Any other path goes Home (the root route's `notFoundComponent`). A route that throws, or whose chunk didn't load, shows the error screen (`src/ui/error-screen.tsx`, the router's `defaultErrorComponent` in `src/router.tsx`): a few words and a Reload button. Keep it free of app state, router hooks, contexts and lazy chunks, since any of those may be what broke; its texts come from `errorText`, which works before i18next has started.

The dev tools are `/menu/dev` (`_app/menu_.dev.tsx`, a `SubScreen` below the Menu). They are in every build and on in none: the user turns them on under `/menu/info` (`devTools` in the settings save), and until then the route redirects there (`requireDevTools`). Never turn them on by environment: they must work in the installed app on a phone. Keep their code in a chunk that loads only when they open, and their texts in English.

**The page scrolls, not a container.** The header is `sticky`, the bottom bar `fixed`, and `<main>` is padded by `--bottom-nav-space`, which is everything the bar covers (`src/css/index.css`); use that variable for anything else that must clear the bar, as `ActionBar` and the toasts do. So the router restores the scroll position by itself and a tap on the iOS status bar scrolls to the top. A screen whose list should fill the screen is a full-height page: its root has `data-slot="full-height-page"`, its fixed blocks are `shrink-0` and its list is `min-h-0 flex-1 overflow-y-auto` with a `data-scroll-restoration-id` (`src/ui/items.tsx`). Write no heights: the shell gives the page the space between the bars.

## State and storage

Where a piece of state lives follows from who expects it back:

- **In the URL**, as validated search params: view state that a link, Back or a reload should keep. `sort` and `show` on `/items` (`src/ui/util/search.ts`). A validator returns every key, `undefined` for an invalid value or a default, so a bad value falls back to the default and defaults stay out of the URL. A change of filter replaces the history entry.
- **In `localStorage`**, through `src/store/`: what the user made or chose. `App` owns the saves (items, settings) and the actions on them, and the routes read them with `useApp()` (`src/ui/use-app.ts`), so they survive moving between sections.
- **In the component**: mid-action state, like the draft of a new item.

Every key is in `src/store/const/storage-keys.ts`, as `starter:<thing>:v<N>`. A loader checks what it reads and falls back to the default; it never throws, since a broken save must not stop the app. A store function takes the current save and returns the next one, saved; call it from an event handler, not inside a state updater, which React may run twice. Every write of what the user made or chose (the items, the settings) goes through `writeJson` (`src/store/util/storage.ts`): it never throws, and when storage is full or blocked it tells `onSaveFailed`, so that the user reads one toast (`src/ui/use-save-failed.ts`) and the app goes on with what it holds in memory. Where the browser blocks storage altogether the app runs on one in memory (`ensureStorage`), and the first save tells the user the same. Four small marks write in a `try` of their own and say nothing when it fails, because each then only shows something once more: `started.ts`, `install-hint.ts`, and `snooze.ts` and `last-version.ts` in `src/update/`. A new shape gets a new version number and a loader that reads the old one. The app asks the browser to keep its data (`requestPersistentStorage`) after the first action worth keeping, not at launch.

## Screens

Each screen does one job, and anything else is a link away.

- **No tabs across the top.** No tab lists, and no row of buttons that switches what the page is. A new area is a new route.
- **A section is a hub.** The sections in the bottom bar open on their main job and lead to their other screens (the Menu is only its rows). The bottom bar always opens the hub, never the last screen below it.
- **Hub links say what is happening.** Each `HubLink` (`src/ui/rows.tsx`) has a name and a few live words ("3 waiting", "All on"), and a dot when it needs the user. A dot never stands without words.
- **Two kinds of screen below a hub.** To look around or act on a list: a `SubScreen` (`src/ui/sub-screen.tsx`), with a back arrow and the bottom bar still there. For a task that leaving throws away, like a new item: full screen, with a cross. Both use `ScreenHeader` for the bar and `useLeave` for the way out; don't build another bar. Name the route file `_app/<section>_.<screen>.tsx`.
- **One primary action, at the bottom.** A `BigButton` in an `ActionBar`, in thumb reach. A disabled one says why in its own label ("Name it first").
- **Secondary actions sit behind one menu button on phones** and in a toolbar from `md` up. Both are drawn from one list (`ScreenActions`, `src/ui/screen-actions.tsx`), so a new action can't be added to one and forgotten in the other. Never put two or more links side by side across the top of a phone screen: that is a tab bar again.
- **Lists are full-width rows.** A name over a note, a chevron or a switch at the right, and the whole row is the target (`src/ui/rows.tsx`). No border around content on a phone: the screen's edges are frame enough.
- **No paragraphs above the content.** How something works goes behind an `InfoButton`, one short line per rule (`src/ui/const/rules.ts`). Above the content there is room for a status of a few words. An empty or finished state says what comes next.
- **Nothing moves after an action.** Two states share one grid cell and a short notice is laid over the screen (`src/ui/item-detail.tsx`), the reason sits in the control (`src/ui/new-item.tsx`), and what comes and goes keeps its room (`src/ui/items.tsx`). Each has a comment where it is done.
- **Confirmations can be turned off.** An action that can't be undone asks first, in a `Confirm` (never `window.confirm()`); pressing outside it is the safe answer. Each has a `ConfirmId`, which is an entry in `CONFIRM_IDS` (`src/store/const/settings.ts`), and so a switch on `/menu/confirmations`: add a new one to that list and the type checker asks for the rest. Open the question with a `ConfirmTrigger`, or read the switch with `useAsksFirst` (`src/ui/use-asks-first.ts`). A new one starts on.
- **One sheet.** Anything that opens over a screen to be read or chosen from is a `ResponsiveSheet`: a bottom drawer on phones, a dialog from `md` up. The update sheet has the same two forms and is not built on it, because its head and its buttons are its own (`src/ui/update-sheet.tsx`).
- **Old links keep working.** Moving a screen or renaming a search param comes with a redirect and a test (`_app/menu_.theme.tsx`, `movedItemsSearch`, `src/ui/__tests__/moved-screens.test.ts`).
- **Look at it.** Check a UI change in a browser at 375px and 1280px, in light and in dark, before you call it done.

## Mobile first

Starter is designed for phones first. Lay out for a ~375px-wide screen and widen from there; keep primary actions in thumb reach, respect `env(safe-area-inset-*)`, and size with `dvh`, not `vh`.

The sections are one table, `src/ui/const/sections.ts`: at most five, and the last is the Menu. Their links (`src/ui/section-nav.tsx`) are a bottom bar on phones, an icon in a pill over a one-word label, and five must fit at 320px. From the `md` breakpoint (48rem, `DESKTOP` in `src/ui/const/media.ts`) up there is no bar: the menu button in the header opens them in a drawer from the left (`SectionMenu`), where the Menu is called Settings.

These exist for the iPhone and can't be checked in a desktop browser. Each has a comment where it lives; don't change one without trying it on a phone:

- `apple-mobile-web-app-status-bar-style` stays `default`. `black-translucent` shortens an installed app's viewport and leaves a gap under the bottom bar.
- Inputs are 16px on phones (`text-base md:text-sm`): Safari zooms the page into a smaller one.
- Buttons, section links and rows are tap targets: `touch-action: manipulation`, no text selection, no callout, no gray tap flash. `button` gets its part from `src/css/index.css`; a link or a label that is a control carries `TAP_TARGET` (`src/ui/const/tap-target.ts`) itself, as the rows and `BigButton` do. A link in running text stays a link. A target is at least 44px: an icon button is `size="icon-xl"`, and a control drawn smaller adds `TAP_AREA` from the same file, which grows the target and not the look. Each has a pressed state: an `active:` class beside every `hover:`.
- The bars pad themselves by the safe areas, so their backgrounds reach the screen's edge. To the sides too: the bottom bar is `fixed`, outside the body's side padding, and the two headers step out of it with negative margins (`src/ui/app.tsx`, `src/ui/screen-header.tsx`).
- Safari on iOS has no install prompt and may delete an unused site's data after 7 days, so Home shows the Add to Home Screen hint there (`src/ui/install-hint.tsx`) and the first-visit page tells iPhone users to install first.

The icons in `public/` were made once and are committed; no icon tool is installed. Each is a screenshot of an inline SVG, taken with Playwright's Chromium at the icon's size (`page.setContent`, then `page.screenshot`, with `omitBackground` where the corners are clear): `pwa-192x192.png` and `pwa-512x512.png` are a rounded tile on a clear background, `maskable-512x512.png` and `apple-touch-icon.png` (180px) are the tile's color to every edge, with the mark at 72% and 90% of its size. `src/__tests__/manifest.test.ts` checks their sizes, that the last two are opaque, and that the manifest's colors are the default theme's light background.

## Styling

Tailwind CSS v4 with the shadcn theme tokens in `src/css/index.css`. The colors are themes: one file per theme in `src/themes/`, each token an OKLCH color for light and one for dark. The root route inlines them in the head as `light-dark()` pairs, so the first paint has them; the mode (System, Light or Dark) is `data-color-scheme` on `<html>` and the theme `data-theme`, both set before the first paint by the `Preferences` script (`src/store/appearance.ts`). To add a theme, copy `src/themes/ocean.ts` and list it in `src/themes/registry.ts`; the tests check its tokens and contrast. `ThemeColorMeta` keeps the browser's `theme-color` on the theme's background. Use the tokens (`bg-background`, `text-muted-foreground`), never a color of your own, or it won't follow the theme.

Every stylesheet lives in `src/css/`, never beside the component that uses it (a Biome plugin, `biome-plugins/css-in-src-css.grit`, rejects importing a local `.css` file from anywhere else). When styling something, reach for these in order:

1. **Tailwind classes** on the element.
2. **A CSS module** (`src/css/<name>.module.css`) where Tailwind can't express it.
3. **Plain CSS** (`src/css/<name>.css`) only where neither works, such as global keyframes or selectors across components.

No `!important`, and no Tailwind `!` suffix, also not in a generated component: take out one that `shadcn add` brings and look whether anything changed. A component that needs another look gets a variant (`size="xl"` on `Button`), not classes that fight the ones it has.

What moves has an answer for Reduce Motion (`prefers-reduced-motion`). A slide, a zoom, a spin or a change of size goes behind `motion-safe:`, and a fade stays where the thing must still be seen to arrive (`src/components/ui/alert-dialog.tsx`); what only decorates gets `motion-reduce:transition-none`. A change of color or opacity may stay, and so does the one pixel a `Button` goes down while it is pressed: that is the answer to the press, not a movement to watch. Script asks before it moves anything: `window.matchMedia(REDUCED_MOTION)` (`src/ui/const/media.ts`) before a smooth scroll. The drawers' answer is plain CSS at the end of `src/css/index.css`, because no class reaches vaul's own stylesheet: read its comment before you touch it.

## Code style

`pnpm lint` enforces most of this with Biome (`biome.json` and the GritQL plugins in `biome-plugins/`):

- **File names are kebab-case**: `app.tsx`, `item-detail.tsx`, `use-leave.ts`. The exceptions are the route files in `src/routes/`, named by TanStack Router's rules (`__root.tsx`, `items_.$itemId.tsx`), and the generated `src/routeTree.gen.ts`, which Biome skips (never edit it by hand; it is committed).
- **No single-letter names** for variables, parameters or catch bindings: `item`, not `i`; `index`, not `i`; `event`, not `e`. `_` is fine for an unused parameter, and `t` for i18next's translate function. Avoid cryptic abbreviations too. The linter checks the length of variables, parameters and catch bindings only. It does not see a name taken by shorthand destructuring (`const { x, y } = point`), a type parameter (`<T>`), or the name of a function, a type, a class or an import namespace. Those are on you: rename on the way out (`const { x: left, y: top } = point`) and give a type parameter a word (`<Result>`).
- **Braces on every `if`, `else` and loop**, also around a single `return`. A line added later can't fall outside the condition.

  ```ts
  // Don't
  if (!item) return null;

  // Do
  if (!item) {
    return null;
  }
  ```

- **Only `const`.** No `let` or `var`.
- **No reassignment.** Don't write `x = x + 1`, `total += price`, `count++` or `half /= 2`: declare a new const (`const next = x + 1`). Spell out the arithmetic. A ref counts: `ref.current = value` is a reassignment, so keep what changes in state.
- **No nested ternaries.** Use a lookup table, an array index, or a small function with early returns instead of `a ? b : c ? d : e`.
- **Prefer immutable code.** Never mutate an object key (`object.key = value`) or array element: build a new object or array (`{ ...object, key: value }`, `map`, `filter`, `reduce`, `flatMap`, `toSorted`, `with`). Avoid `push`, `splice`, in-place `sort` and `Object.assign` onto an existing object. The linter catches assignments; mutating methods are on you.
- **Separate utils, types and constants.** Standalone helper functions, shared types and constant tables go in their own `util/`, `types/` and `const/` folders, as in `src/ui/` and `src/store/`. A small area that would have one file in each has `util.ts`, `types.ts` and `const.ts` instead, as in `src/update/` and under `scripts/`. A file's single main function and a component's own props type can stay with it.
- **Tests go in a `__tests__` folder** beside the code they test, never next to the file (`src/store/__tests__/items.test.ts` tests `src/store/items.ts`). Biome rejects a test file outside `__tests__`.
- **Import what the code uses, and mock modules in tests.** Code imports and calls the modules it needs. Don't pass one in through a context, a `deps` object, a factory or an extra parameter only so that a test can swap it: every signature then carries the tests' needs. A test that must not reach a real module replaces it with `vi.mock`, as `src/ui/__tests__/require-dev-tools.test.ts` does with the settings store that the route guard reads. A value is not a module: the time, a new id and chance stay parameters with real defaults (`addItem(items, draft, id = crypto.randomUUID(), now = new Date())`), so that a store function gives the same answer for the same input. Nor is a browser object: where a test must replace `navigator`, `window` or `document`, the function takes the part it uses as a parameter, typed as that part and with the real object as its default. That is the accepted form: `requestPersistentStorage(storage = navigator.storage)`, `ensureStorage(view)`, `deviceOf` in `src/ui/util/device.ts`, and the `nav`, `doc` and `win` options in `src/pwa.ts`. Where many functions read one global (`localStorage` in `src/store/`), stub the global instead (`vi.stubGlobal`, as `src/store/__tests__/util/memory-storage.ts` does). No check holds this rule.
- **Comments say why**, in a line, where the code doesn't. Not what the code does, and not what it used to do.
- **American English** in every text a user reads, in comments and in docs: `color`, `canceled`, `behavior`. No check holds this either.

Where an API only takes a write (the one flag in `src/store/util/persist.ts`), keep the imperative line and suppress the one rule with the reason: `// biome-ignore lint/plugin/no-reassignment: <why>`.

## Languages

Every text a user can read is translated: `t('items.empty')`, with the English in `src/i18n/locales/en/ui.json`. Read [`src/i18n/README.md`](src/i18n/README.md) before you add or change any text. In short: one sentence is one key, counts are plurals, helpers take `t`, tables hold keys. `src/store/` returns data and never imports i18next. The dev tools page, scripts and errors for developers stay in English. Run `pnpm i18n:sync` after changing the English file. Brazilian Portuguese ships as a draft: it is in dev builds only, until a fluent reader has checked it.

## Dependencies

pnpm, with the version pinned in `packageManager`; Node 24 (`.node-version`). pnpm refuses an install script that has no decision in `pnpm-workspace.yaml`: decide each one, with a word on why beside it. `pnpm approve-builds <package>` writes a yes and `pnpm approve-builds '!<package>'` a no, as `build: true` or `build: false` under `permissions`; the two entries under `allowBuilds` are the scaffold's, in an older form that works as well. If pnpm refuses a version as too new, take the newest one it allows; don't turn the rule off. `@biomejs/biome` is pinned exactly, since its version is also in `biome.json`'s `$schema`.

## Offline and the service worker

The app works without a network after one visit. `pnpm build` ends with `scripts/build-sw/build-sw.ts`, which writes `dist/client/sw.js` with Workbox over the finished site. It is a step after `vite build`, not a Vite plugin: the prerendered `index.html` is written last, so only then is the whole site there to list. The options are in `scripts/build-sw/const.ts`, each with its reason.

- **The whole site is precached**: the shell, every route's chunk, the fonts and icons. A file type the build starts to emit must be added to `globPatterns`, or that file is missing offline. A Workbox warning fails the build for the same reason.
- **Three things stay out**, and the build checks the first two after writing the worker: `releases.json` (the running app is the old version, so the next one's notes must come from the network), the first-visit page's chunk (whoever is past that page never needs it), and the chunks of languages this build doesn't offer. The first-visit chunk is left out by the name of its file, `FIRST_VISIT_CHUNK` in `scripts/build-sw/const.ts`. The build fails when no file has that name: after renaming `src/ui/landing/landing.tsx`, set the constant to match, and keep the page a lazy chunk.
- **`skipWaiting` is off.** A new worker waits until the user presses "Update now", so the page never changes under them. `clientsClaim` is on, so the page of the very first visit comes under the worker too.
- **The host must not cache `/sw.js` or `/releases.json`** (`infra/pages/_headers`). `/assets/*` is cached for a year, since those names hold a content hash. Keep the rules from overlapping: Cloudflare Pages joins the values of every rule that matches a path.

After changing the build, the worker's options or `src/pwa.ts`, run `pnpm check:updates` (see Updates). It also opens every route with the server stopped, makes an item there and turns the dev tools on. A new route gets a line in that scenario (`scripts/check-updates/check-updates.ts`).

## Updates

A new version downloads by itself and the user chooses when it goes in. There are three places a user meets a version, all drawn by one component, `UpdateSheet` (`src/ui/update-sheet.tsx`):

- **"Update ready"** (`UpdatePrompt`), when a version has downloaded: the notes of every release since theirs, with "Update now" and "Later".
- **"Starter was updated"** (`WhatsNew`), after a version went in by itself, which happens when the app was closed: the same notes with "Got it", or a toast when that version has none.
- **Info in the Menu** (`UpdateRows`): the Version row opens that version's notes, and "Check for updates" looks for a new one now and opens the sheet at once.

`src/pwa.ts` finds new versions and `src/update/` holds the rules, without React; the root route (`src/routes/__root.tsx`) owns the state and mounts the two sheets. Every rule below came from a bug, and has a comment where it lives. Don't simplify one away:

- **The app does its own checks**: when it comes back to the foreground, when the device comes online, and every five minutes on screen, with a retry after a failure. A browser alone checks on navigation, and an installed app can stay open for days.
- **It listens to the browser's own events, not `workbox-window`,** which stops after the first update it finds in a long-open page.
- **Each downloaded worker is announced once, and every later one too.** The root route stores a fresh object for each, because the prompt looks again only when that object changes.
- **"Update now" activates whatever is waiting at that moment,** not the worker the sheet was opened for, and reloads when the new worker takes the page, or after five seconds anyway.
- **The notes come from the network, never the cache,** with a five-second limit, and never hold the update back: without them the sheet says a new version is ready.
- **The sheet waits for a quiet moment** (`src/update/quiet-moment.ts`): the app on screen, nothing open over the page, not in a full-screen task, and no touch for two seconds. A sheet mounted at the root would be inert under an open dialog anyway. A full-screen task is whatever `useFullScreenTask` says it is; there is no second list. Nothing in that wait may throw, so it uses no browser API newer than the oldest browser the app runs in: its callers don't wait for it, and an error there only shows as a sheet that never opens.
- **"Later" puts off that one version until the next day.** A newer version is offered at once. "Check for updates" skips both the wait and "Later", because the user asked.
- **Nothing is saved under the first-visit page.** Both sheets mount inside the `FirstVisit` gate: `WhatsNew` saves the last version seen, and any saved key would end the first visit.
- **The sheets are in the first bundle, not a lazy chunk.** An update is offered when the host already has the next build and no longer this one's files, so a chunk asked for at that moment may not be there. `chunkSizeWarningLimit` in `vite.config.ts` sits just above the first bundle's size: when the build warns, find what got in before you raise it.

`pnpm check:updates` proves all of it in Chromium against the production build in `dist/client`: it puts new versions live under an open app and looks for the sheets (`scripts/check-updates/`). Run `pnpm build` first, and run it after any change to these files or to the service worker; the unit tests can't see how a real browser finds and activates a worker. The dev tools page shows every state of the sheet without an update, for looking at it on a phone.

The notes are written in English only, so the sheet marks them `lang="en"`.

## Releases and deploys

Every merge to `main` that changes the app becomes a release, and only a release is deployed. Read [`changelog/README.md`](changelog/README.md) before you open a pull request: a branch that changes the app adds `changelog/pending/<branch>.md` with its notes for users, or the one line `Internal`. `pnpm release:check` fails without it.

- **Nobody sets a version by hand.** `.github/workflows/deploy.yml` runs `scripts/release/release.ts`, which picks the version (a "New" note is a minor, any other change to the app a patch, no change to the app no release), writes `public/releases.json` from the notes and `CHANGELOG.md` from the commit messages, and sets `package.json`. The workflow commits that as `chore(release): v<version>`, tags it and pushes both together.
- **`APP_PATHS` in `scripts/release/const.ts` is what counts as the app,** with the dependencies and the `build` script in `package.json` and the lockfile. Add a path there when the build starts to read a new one, or changes to it will never be released.
- **Deploy only on a release.** Every build differs, so every deploy offers all users an update. A push that does not change the app deploys nothing; run the Deploy workflow by hand to deploy anyway.
- **Use Conventional Commits and merge with a merge commit.** The technical changelog is made from the commit subjects, one line each.
- **The scripts use git.** `scripts/release/__tests__/` runs them in scratch repositories in the temp folder, and with them the four steps of the deploy workflow that have a script of several lines (Check the setup, Release, Decide whether to deploy, Prepare the site). What only GitHub does is not run anywhere: the triggers, the expressions and the actions. When you change a step's script in the workflow, keep it free of `${{ }}` (it reads its values from `env`), and run `pnpm test`.

`.github/workflows/ci.yml` runs the checks below up to the build on every pull request and on `main`. The browser checks (`check:updates`, `perf`) are not in CI: run them yourself.

### Before the first deploy

The deploy workflow needs these once, outside the repository. Do them before the workflow file reaches `main`: its first step fails, before any release is made, while a secret or the variable is missing.

1. **A Cloudflare Pages project.** `pnpm exec wrangler login`, then `pnpm exec wrangler pages project create <name> --production-branch main`. The workflow does not create it.
2. **A Cloudflare API token** with the permission Account, Cloudflare Pages, Edit, saved as the repository secret `CLOUDFLARE_API_TOKEN`.
3. **The account's id** as the repository secret `CLOUDFLARE_ACCOUNT_ID`.
4. **The project's name** as the repository variable `CLOUDFLARE_PROJECT_NAME`.
5. **The first release tag**, on the commit whose `package.json` has that version: `git tag v0.1.0`, then `git push origin v0.1.0`. `public/releases.json` and `CHANGELOG.md` already hold that version.
6. **`main` must accept the workflow's push.** The release commit is pushed with the workflow's own token, so a rule that protects `main` needs an exception for GitHub Actions.

`wrangler` is a dev dependency on purpose: the deploy action uses the one it finds and otherwise installs its own, which pnpm refuses. That is also why `workerd` has a decision in `pnpm-workspace.yaml`.

## Performance

`pnpm perf` compares the speed of your checkout with its base. It builds both for production, serves them side by side, and runs the journeys in `scripts/perf/scenarios.ts` on each in Chromium, in pairs, on a phone-sized screen with a save of a known size. The base is where your branch left `origin/main`; fetch it first, and pass `--base <ref>` for a stacked branch.

- **Run it before you call a change to the app done,** and report the base, any warning, and the path of `report.md`. `pnpm perf:full` runs every journey with more pairs: use it for changes to shared rendering, navigation or storage.
- **It is not in CI.** It needs a quiet machine. It takes a lock for the whole machine, so a second run waits for the first; don't run builds or tests beside it.
- **A warning is advice, a failure is not.** A step is a warning when it is slower by both 30 ms and 10%, or has 3 points more slow frames, in two batches in a row; once is `inconclusive`. Slow frames are counted only in a step of 34 frames or more, where one frame weighs less than 3 points; in a shorter step the row says `info`. Reproduce a warning (`pnpm perf --scenario <id> --trace`), then fix it or say why it is worth it. A journey that breaks exits non-zero: repair it before trusting any timing.
- **Add a journey with the feature** when it brings a new interaction or a costly path: the comment at the top of `scenarios.ts` says how. A journey for a screen the base doesn't have names that screen's file in `featureFile`.
- **`pnpm perf:verify` checks the checker**: it blocks a page for 200 ms and expects a warning. Run it after changing the probe, the scoring or the browser.

The base is built in a clone in the temp folder with its own dependencies, so choose a base you trust. Reports stay in `perf-results/`, which git ignores. Headless Chromium on a desktop is not a phone: compare runs only within one machine, and try what matters on a real device.

## Checks

```sh
pnpm release:check
pnpm lint
pnpm format:check
pnpm typecheck
pnpm i18n:check
pnpm test
pnpm build
pnpm check:updates
pnpm perf
```

Run every check before you call the work done. `pnpm release:check` compares the branch with `origin/main`, so fetch first, and pass `--base <ref>` for a stacked branch: it fails when the branch changes the app and adds no notes file (see Releases and deploys). CI runs the list down to the build. After adding a route file, `pnpm typecheck` and `pnpm build` both fail ("not assignable to parameter of type 'keyof FileRoutesByPath'") until the plugin has written `src/routeTree.gen.ts` again: run `pnpm dev` once, or `pnpm exec vite build`, and commit the file. `pnpm format:check` fails on formatting, also of Markdown and JSON, and on imports that are out of order; `pnpm format` fixes both and changes nothing else. `pnpm lint` does not look at either. `pnpm dev` serves on port 5273.

The last two drive Chromium (`pnpm exec playwright install chromium`, once). `check:updates` needs the build before it. `perf` needs a git history with the base in it, and takes a few minutes; on a change that touches no app path it has nothing to find.

Then look at it, at 375px and 1280px, in light and in dark. `pnpm dev` is enough for a screen. The dev server registers no service worker, so anything about offline or updates is looked at on the build: `pnpm build`, then `pnpm preview`, which serves `dist/client` on port 4273 the way Cloudflare Pages does (`wrangler pages dev`, with the rules of `infra/pages/_headers` copied in): every path that is not a file gets `index.html`, and `/sw.js` is not cached. Not `vite preview`: in a TanStack Start project that starts the framework's own server, which renders each path in Node and answers an unknown one with 404, and no user ever gets that. The date in the script only keeps Wrangler from warning that none is set: a site without Functions runs no Worker code.

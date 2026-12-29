# Agent instructions

Starter is a small app that carries the patterns of web-bp: a mobile-first web app, installed from the browser, with everything saved on the device. Its code is meant to be read: a comment says why wherever the reason isn't plain from the code. Keep it that way.

## Building UI

All UI components are built on the [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/react`, `@ui-sdk/core`). Use it whenever you add or change a UI component; don't reach for another component library or hand-roll the behavior.

- **Start from shadcn/ui.** `components.json` sets the `ui-sdk` base, so shadcn components are UI SDK components with Tailwind styles. Add one with `pnpm exec shadcn add <name>`; it lands in `src/components/ui/`. Look before you overwrite one: `button.tsx` (the `xl` size, disabled styles), `alert-dialog.tsx` (a sheet on phones) and `drawer.tsx` carry local changes, each with a comment.
- **No shadcn component for it?** Use the UI SDK component directly from its entry (`import { Tabs } from "@ui-sdk/react/tabs"`), and if the UI SDK doesn't ship one either, build it from `@ui-sdk/core` behaviors.
- **Drawers are the exception: they use [vaul](https://vaul.emilkowal.ski/).** `src/components/ui/drawer.tsx` wraps it (a shadcn-style API: `Drawer`, `DrawerContent`, `DrawerClose asChild` and so on) and renders each drawer into a wrapper in the top layer, so it stacks with the UI SDK's dialogs. Use it for every drawer and bottom sheet, not the UI SDK drawer; put `data-vaul-no-drag` on anything inside that takes its own drags.
- **What a drawer opens renders inside its content**, and a drawer opened from a dialog inside that dialog's content, as `ScreenActions` does with its confirmation. Mounted apart they stack right and don't work: the dialog makes the drawer inert, or the drawer takes the dialog's presses. After any change to a dialog or the drawer, open both Layers benches on the dev tools page (`src/ui/dev-layers.tsx`).
- **Never hand-roll a widget role.** A `div` with `role="dialog"`, `"tablist"`, `"listbox"`, `"menu"`, `"switch"` and so on is a bug here: the UI SDK has that component.
- **A disabled button stays focusable** (`focusableWhenDisabled`), so the UI SDK marks it with `data-disabled` and `aria-disabled`, not `disabled`. Style it with `data-disabled:`; `disabled:` never applies.
- **Read the docs in the package, not from memory.** The UI SDK's skill is at `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md` and the docs for the installed version at `node_modules/@ui-sdk/react/docs/llms.txt` (an index; read only the pages you need). TanStack's are under `node_modules/@tanstack/react-router/skills/` and `node_modules/@tanstack/react-start/skills/`. `pnpm-workspace.yaml` keeps pnpm from linking them into the repo.

## Imports

Import from the source module directly. Don't add files that only re-export something: import `cn` from `'cn'` (`components.json` makes shadcn do the same). `@/` is `src/` (`paths` in `tsconfig.json`, which Vite and Vitest read).

## App shell

Starter runs on TanStack Start in SPA mode. `src/routes/__root.tsx` is the document shell (head tags, the stylesheet `src/css/index.css`, the theme colors, toasts); the build prerenders it in Node into `dist/client/index.html`, so it must not touch `window`, `document`, `localStorage` and the like while rendering. Routes render in the browser only (`ClientOnly` in the root route), behind three gates, outermost first: storage that works (`ensureStorage`, as the root route's file loads), the user's language loaded (`src/ui/translated.tsx`), and the first visit.

A browser that never used the app gets the first-visit page (`src/ui/landing/`) instead of all that, on any URL, until the user presses Start: `FirstVisit` (`src/ui/first-visit.tsx`) wraps the root route's content. It shows when `localStorage` has no `starter:` key and the page is not the installed app, so nothing on it, or running under it, may save such a key. The app must not mount there. It is a lazy chunk, so users past it never download it.

Each section is a route under the pathless layout `src/routes/_app.tsx`: `/` (Home), `/items` and `/menu`. Below them are the screens each section links to: `/items/$itemId`, `/menu/appearance`, `/menu/confirmations`, `/menu/language` and `/menu/info` (`SubScreen`: on phones its bar takes the app header's place, the bottom bar stays), and one full-screen task, `/items/new`, where `App` draws no header and no bottom bar. A route makes itself one with `staticData: { fullScreen: true }`, and `useFullScreenTask` (`src/ui/use-full-screen.ts`) is the one place that reads it: never keep a list of such paths. See Screens for when to use which. The layout renders `App` (`src/ui/app.tsx`), the shell around them: the header and the section links (`src/ui/section-nav.tsx`). Any other path goes Home (the root route's `notFoundComponent`).

The dev tools are `/menu/dev` (`_app/menu_.dev.tsx`, a `SubScreen` below the Menu). They are in every build and on in none: the user turns them on under `/menu/info` (`devTools` in the settings save), and until then the route redirects there (`requireDevTools`). Never turn them on by environment: they must work in the installed app on a phone. Keep their code in a chunk that loads only when they open, and their texts in English.

**The page scrolls, not a container.** The header is `sticky`, the bottom bar `fixed`, and `<main>` is padded by `--bottom-nav-space`, which is everything the bar covers (`src/css/index.css`); use that variable for anything else that must clear the bar, as `ActionBar` and the toasts do. So the router restores the scroll position by itself and a tap on the iOS status bar scrolls to the top. A screen whose list should fill the screen is a full-height page: its root has `data-slot="full-height-page"`, its fixed blocks are `shrink-0` and its list is `min-h-0 flex-1 overflow-y-auto` with a `data-scroll-restoration-id` (`src/ui/items.tsx`). Write no heights: the shell gives the page the space between the bars.

## State and storage

Where a piece of state lives follows from who expects it back:

- **In the URL**, as validated search params: view state that a link, Back or a reload should keep. `sort` and `show` on `/items` (`src/ui/util/search.ts`). A validator returns every key, `undefined` for an invalid value or a default, so a bad value falls back to the default and defaults stay out of the URL. A change of filter replaces the history entry.
- **In `localStorage`**, through `src/store/`: what the user made or chose. `App` owns the saves (items, settings) and the actions on them, and the routes read them with `useApp()` (`src/ui/use-app.ts`), so they survive moving between sections.
- **In the component**: mid-action state, like the draft of a new item.

Every key is in `src/store/const/storage-keys.ts`, as `starter:<thing>:v<N>`. A loader checks what it reads and falls back to the default; it never throws, since a broken save must not stop the app. A store function takes the current save and returns the next one, saved; call it from an event handler, not inside a state updater, which React may run twice. A new shape gets a new version number and a loader that reads the old one. The app asks the browser to keep its data (`requestPersistentStorage`) after the first action worth keeping, not at launch.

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
- **Nothing moves after an action.** Two states share one grid cell, a short notice is laid over the screen, the reason sits in the control, and what comes and goes keeps its room (`src/ui/item-detail.tsx` shows each, with a comment).
- **Confirmations can be turned off.** An action that can't be undone asks first, in a `Confirm` (never `window.confirm()`); pressing outside it is the safe answer. Each has a `ConfirmId` (`src/store/types/settings.ts`) and so a switch on `/menu/confirmations`. Open the question with a `ConfirmTrigger`, or read the switch with `useAsksFirst` (`src/ui/use-asks-first.ts`). A new one starts on.
- **One sheet.** Anything that opens over a screen to be read or chosen from is a `ResponsiveSheet`: a bottom drawer on phones, a dialog from `md` up.
- **Old links keep working.** Moving a screen or renaming a search param comes with a redirect and a test (`_app/menu_.theme.tsx`, `movedItemsSearch`, `src/ui/__tests__/moved-screens.test.ts`).
- **Look at it.** Check a UI change in a browser at 375px and 1280px, in light and in dark, before you call it done.

## Mobile first

Starter is designed for phones first. Lay out for a ~375px-wide screen and widen from there; keep primary actions in thumb reach, respect `env(safe-area-inset-*)`, and size with `dvh`, not `vh`.

The sections are one table, `src/ui/const/sections.ts`: at most five, and the last is the Menu. Their links (`src/ui/section-nav.tsx`) are a bottom bar on phones, an icon in a pill over a one-word label, and five must fit at 320px. From the `md` breakpoint (48rem, `DESKTOP` in `src/ui/const/media.ts`) up there is no bar: the menu button in the header opens them in a drawer from the left (`SectionMenu`), where the Menu is called Settings.

These exist for the iPhone and can't be checked in a desktop browser. Each has a comment where it lives; don't change one without trying it on a phone:

- `apple-mobile-web-app-status-bar-style` stays `default`. `black-translucent` shortens an installed app's viewport and leaves a gap under the bottom bar.
- Inputs are 16px on phones (`text-base md:text-sm`): Safari zooms the page into a smaller one.
- Buttons and section links are tap targets: `touch-action: manipulation`, no text selection, no callout, no gray tap flash.
- The bars pad themselves by the safe areas, so their backgrounds reach the screen's edge.
- Safari on iOS has no install prompt and may delete an unused site's data after 7 days, so Home shows the Add to Home Screen hint there (`src/ui/install-hint.tsx`) and the first-visit page tells iPhone users to install first.

The icons in `public/` were made once and are committed; no icon tool is installed. Each is a screenshot of an inline SVG, taken with Playwright's Chromium at the icon's size (`page.setContent`, then `page.screenshot`, with `omitBackground` where the corners are clear): `pwa-192x192.png` and `pwa-512x512.png` are a rounded tile on a clear background, `maskable-512x512.png` and `apple-touch-icon.png` (180px) are the tile's color to every edge, with the mark at 72% and 90% of its size. `src/__tests__/manifest.test.ts` checks their sizes, that the last two are opaque, and that the manifest's colors are the default theme's light background.

## Styling

Tailwind CSS v4 with the shadcn theme tokens in `src/css/index.css`. The colors are themes: one file per theme in `src/themes/`, each token an OKLCH color for light and one for dark. The root route inlines them in the head as `light-dark()` pairs, so the first paint has them; the mode (System, Light or Dark) is `data-color-scheme` on `<html>` and the theme `data-theme`, both set before the first paint by the `Preferences` script (`src/store/appearance.ts`). To add a theme, copy `src/themes/ocean.ts` and list it in `src/themes/registry.ts`; the tests check its tokens and contrast. `ThemeColorMeta` keeps the browser's `theme-color` on the theme's background. Use the tokens (`bg-background`, `text-muted-foreground`), never a color of your own, or it won't follow the theme.

Every stylesheet lives in `src/css/`, never beside the component that uses it (a Biome plugin, `biome-plugins/css-in-src-css.grit`, rejects importing a local `.css` file from anywhere else). When styling something, reach for these in order:

1. **Tailwind classes** on the element.
2. **A CSS module** (`src/css/<name>.module.css`) where Tailwind can't express it.
3. **Plain CSS** (`src/css/<name>.css`) only where neither works, such as global keyframes or selectors across components.

No `!important`. A component that needs another look gets a variant (`size="xl"` on `Button`), not classes that fight the ones it has. An animation has a `motion-reduce:` answer.

## Code style

`pnpm lint` enforces most of this with Biome (`biome.json` and the GritQL plugins in `biome-plugins/`):

- **File names are kebab-case**: `app.tsx`, `item-detail.tsx`, `use-leave.ts`. The exceptions are the route files in `src/routes/`, named by TanStack Router's rules (`__root.tsx`, `items_.$itemId.tsx`), and the generated `src/routeTree.gen.ts`, which Biome skips (never edit it by hand; it is committed).
- **No single-letter names** for variables, parameters or catch bindings: `item`, not `i`; `index`, not `i`; `event`, not `e`. `_` is fine for an unused parameter, and `t` for i18next's translate function. Avoid cryptic abbreviations too.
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
- **Separate utils, types and constants.** Standalone helper functions, shared types and constant tables go in their own `util/`, `types/` and `const/` folders, as in `src/ui/` and `src/store/`. A file's single main function and a component's own props type can stay with it.
- **Tests go in a `__tests__` folder** beside the code they test, never next to the file (`src/store/__tests__/items.test.ts` tests `src/store/items.ts`). Biome rejects a test file outside `__tests__`.
- **Comments say why**, in a line, where the code doesn't. Not what the code does, and not what it used to do.

Where an API only takes a write (the one flag in `src/store/util/persist.ts`), keep the imperative line and suppress the one rule with the reason: `// biome-ignore lint/plugin/no-reassignment: <why>`.

## Languages

Every text a user can read is translated: `t('items.empty')`, with the English in `src/i18n/locales/en/ui.json`. Read [`src/i18n/README.md`](src/i18n/README.md) before you add or change any text. In short: one sentence is one key, counts are plurals, helpers take `t`, tables hold keys. `src/store/` returns data and never imports i18next. The dev tools page, scripts and errors for developers stay in English. Run `pnpm i18n:sync` after changing the English file. Brazilian Portuguese ships as a draft: it is in dev builds only, until a fluent reader has checked it.

## Dependencies

pnpm, with the version pinned in `packageManager`; Node 24 (`.node-version`). pnpm refuses an install script that has no decision under `allowBuilds` in `pnpm-workspace.yaml`: decide each one there, with a word on why. If pnpm refuses a version as too new, take the newest one it allows; don't turn the rule off. `@biomejs/biome` is pinned exactly, since its version is also in `biome.json`'s `$schema`.

## Checks

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm i18n:check
pnpm test
pnpm build
```

Run every check before you call the work done. `pnpm format` fixes the formatting, also of Markdown and JSON. `pnpm dev` serves on port 5273 and `pnpm preview` on 4273.

Then look at it. `dist/client` is a static site, served with a fallback to `index.html` for every path; open it at 375px and 1280px, in light and in dark.

## Not built yet

The app runs without these; the platform work adds them and takes this section out:

- **The service worker.** `build` in `package.json` is `tsc -b && vite build`; the service worker step goes at its end. Until then the app does not work offline.
- **Updates.** `PLACE(updates)` marks where they go: the version row and the "Check for updates" row in `src/ui/info.tsx`, the update sheet's previews in `src/ui/dev-tools.tsx`. The update prompt mounts in `src/routes/__root.tsx`, where a comment says so. It must wait until nothing is open over the page (see Building UI on sheets mounted apart) and never interrupt a full-screen task (`useFullScreenTask`).
- **Releases, the workflows and the performance checks**, with their sections here.

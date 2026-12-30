# Navigation

## What it is and when you need it

Navigation is how a user moves between the sections of an app: a bottom bar on phones, a header on
every screen, and from the `md` breakpoint up a menu button that opens the same links in a drawer
from the left. All of it is drawn from one table of sections.

Read this when you add a bottom bar, add or remove a section, build the desktop layout, or see one
of these: the last row of a screen hidden under the bar, the fifth item clipped on a small phone,
no item lit on a screen below a section, a link in the bar that can be long-pressed into a preview.

**If you came for a gap under the bottom bar in an installed iPhone app, the cause is not the bar.**
It is the `apple-mobile-web-app-status-bar-style` meta tag. Go to "The status bar trap" in
`mobile-and-ios.md`. The first attempt at that bug changed the shell's layout CSS and fixed
nothing.

Screens below a section (the back arrow, the cross) are in `screens.md`. Routes are in
`app-shell.md`.

## The rules

1. **One table holds the sections.** The bar, the drawer, the header's section name and the path
   helpers all read `SECTIONS`. In xcats the links were written out by hand, and a new section meant
   editing eight places.
2. **At most five sections, and the last is the Menu.** Five columns of 64px is what fits a 320px
   phone. The Menu is the overflow slot: settings, info and everything that belongs to no section
   go there. When a sixth thing wants a slot, it goes in the Menu or opens from where its number is
   shown. In xcats the coin shop opened from the coin count and never took a slot.
3. **Each item is an icon in a pill over a one-word label.** The owner chose this look (xcats) over
   icons alone (lembrar). The label is one short word in every language, because five must fit.
4. **The items are links in a `<nav>`, never tabs.** Use the router's `Link` inside
   `<nav aria-label>`. Do not give it `role="tablist"` or `role="tab"`. Moving between pages is what
   links are for; tabs switch panels on one page. Links also get Back, reload and the active state
   from the router for free.
5. **The active item is styled from `aria-current="page"`.** The router sets it on an active link.
   No `activeProps`, no state, no comparing paths by hand.
6. **An item stays lit on the screens below its section and whatever the search params.** The
   bar is the one thing that always says where the user is. `activeOptions` states it. The
   router's defaults give the same for a link that carries no search of its own, as these do; the
   option is what keeps it true for a link that does.
7. **An item always opens its section's hub**, never the last screen the user had open below it. A
   tap on the bar must do the same thing every time.
8. **The bar is `position: fixed` at the bottom, and the page scrolls under it.** See rule 13 of
   `app-shell.md`.
9. **The bottom safe area is padding on the bar itself, written as bare `env()`.** The bar's
   background then reaches the screen's edge under the home indicator. No `max()`: on a phone with
   no inset the bar is exactly its 4rem row.
10. **Everything that must clear the bar uses one variable, `--bottom-nav-space`.** The content's
    padding, a sticky action bar and the toasts all read it. Nobody writes `4rem` or `5rem` for
    this a second time.
11. **The items have no horizontal padding and no minimum width.** Five share 320px. xcats had
    `px-1.5` on each and the fifth item was clipped.
12. **The items are tap targets and say so themselves.** They are links, so the base rule for
    `button` does not reach them. Without their own classes they can be selected, long-pressed into
    a link preview and dragged. The classes are one constant, `TAP_TARGET`, shared with the rows.
13. **A full-screen task has no bar and no header.** The task owns the screen; see `screens.md`.
14. **From `md` (48rem) up there is no bar.** A menu button in the header opens the same links as
    rows in a drawer from the left. There the Menu is called "Settings" and has a gear. The owner's
    decision for new apps; do not build a permanent sidebar unless asked.
15. **A count or a dot never stands without words.** The number in a badge is `aria-hidden` and the
    same fact is in an `sr-only` span that reads as part of the link's name.
16. **No `!important`.** xcats' bar needed several, because its link class was copied from a tab
    trigger and plain CSS had to beat it. Written fresh with `aria-[current=page]:` and `md:`
    variants, none is needed.
17. **No `backdrop-filter` on the bar or the header.** Their backgrounds are opaque. On iOS a
    dialog rendered inside an ancestor with `backdrop-filter` opened in the wrong place, and a blur
    over moving content cost frames.
18. **A first section that will have screens below it gets a path of its own, and `/` redirects to
    it.** A link is lit on the paths under its own, and no path is under `/` in that sense: a Home
    at `/` goes dark on `/counters/abc`, and rule 6 is broken. A section at `/` is for a hub with
    no screen under its path, as the reference's Home and lembrar's are. xcats gave every section
    a path and redirected `/`. Decide it in the plan: a path that shipped has to keep working. This
    is the default until the owner confirms it ([maintaining.md](maintaining.md), "Waiting for
    the owner").

## How it works

### The sections table

`reference/src/ui/const/sections.ts`, with its type in `reference/src/ui/types/sections.ts`:

```ts
export const SECTIONS: readonly Section[] = [
  { id: 'home', to: '/', icon: HouseIcon, title: 'nav.home' },
  { id: 'items', to: '/items', icon: ListChecksIcon, title: 'nav.items', countLabel: 'nav.itemsOpen' },
  {
    id: 'menu',
    to: '/menu',
    icon: CircleEllipsisIcon,
    title: 'nav.menu',
    desktop: { icon: SettingsIcon, title: 'nav.settings' },
  },
];
```

- `to` is the hub. `title` is a translation key, not text (see `i18n.md`).
- `desktop` is another icon and name from `md` up. Only the Menu uses it. The path stays `/menu`.
- `countLabel` is the key of the words that go with a count, for a screen reader. Any section can
  have one. It must be a plural that says the count (`nav.itemsOpen` is ", {{count}} to do"); the
  type accepts any key, so the test below reads each label with a count of 3 and looks for the 3.
  An app whose sections count nothing leaves the counts out whole: the field, the `counts` prop
  of the bar and the drawer, the badge and that test case.

Three helpers in `reference/src/ui/util/sections.ts` read the table: `sectionOfPath` (which section
a path belongs to), `isBelowSection` (whether the path is a screen below a hub) and `sectionTitle`
(the name, "Settings" on desktop).

A test holds rule 2 and rule 3 (`reference/src/ui/__tests__/sections.test.ts`): at most five
sections, the last one is `menu`, each English name matches `/^\S{1,9}$/`, one word of nine
characters at most, and each count label says its count. Keep that test, and check other languages
by eye at 320px: a translation can be longer.

**To add a section:** add a row before the Menu, add its id to `SectionId`, add the route file
`src/routes/_app/<name>.tsx`, add its name under `nav` in the English locale file. If it has a
count, add its words as a plural under `nav` (`nav.<name>Waiting_one`, `_other`), name that key in
`countLabel`, and pass the number in `counts` from `App`. Run the tests and look at the bar at
320px. Nothing in the bar or the drawer changes.

### The bottom bar

`SectionNav` in `reference/src/ui/section-nav.tsx`. The `<nav>`:

```
fixed inset-x-0 bottom-0 z-30 flex border-t bg-card
pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]
md:hidden
```

Each link:

```
group flex h-(--bottom-nav-height) min-w-0 flex-1 flex-col items-center justify-center gap-1
text-xs font-medium text-muted-foreground outline-none active:text-foreground
aria-[current=page]:text-foreground
touch-manipulation select-none [-webkit-touch-callout:none] [-webkit-user-drag:none]
```

The pill around the icon:

```
relative grid h-8 w-14 place-items-center rounded-full transition-colors duration-150 ease-out
group-focus-visible:ring-3 group-focus-visible:ring-ring/50
group-aria-[current=page]:bg-primary/22 group-aria-[current=page]:text-primary
motion-reduce:transition-none
```

The bar in numbers:

| Part | Value |
| --- | --- |
| Row height | `4rem` (64px), set on each link from `--bottom-nav-height` |
| Top edge | `border-t`, 1px |
| Below the row | `env(safe-area-inset-bottom)`: about 34px on an iPhone with a home indicator, 0 elsewhere |
| Item width | equal shares (`flex-1`): 64px at 320px with five items |
| Pill | 56 by 32px (`w-14 h-8`), fully rounded |
| Icon | 24px (`size-6`) |
| Label | 12px (`text-xs`), `font-medium`, under the pill with a 4px gap |
| Idle | icon and label in `text-muted-foreground` |
| Active | label in `text-foreground`; icon in `text-primary` on a pill of `bg-primary/22` |
| Count badge | on the pill's top right shoulder: `absolute -top-1 left-8 h-4 min-w-4 px-1 text-[10px]` |

What is load-bearing and what is free:

| Detail | Load-bearing? |
| --- | --- |
| `fixed inset-x-0 bottom-0` | Yes. The page-scroll model depends on it. |
| `pb-[env(safe-area-inset-bottom)]` on the `<nav>`, no `max()` | Yes. On the links instead, the tap targets grow and the row is no longer 4rem. With `max()` a phone without an inset gets a taller bar. |
| `pl-`/`pr-[env(safe-area-inset-*)]` on the `<nav>` | Yes. A fixed element is not inside the body's side padding, so in landscape the first and last items would sit in the notch. |
| `min-w-0 flex-1`, no `px-*` on the link | Yes. This is what fits five at 320px. |
| The four tap classes | Yes. See `mobile-and-ios.md`. |
| `aria-[current=page]:` for the active look | Yes. It is the only link between the router and the style. |
| `active:text-foreground` on the link | Keep a pressed state of some kind: the tap highlight is off, so this is all a finger gets before the screen changes. The color is free. |
| `md:hidden` | Yes, and it must be the same breakpoint as `DESKTOP` in `reference/src/ui/const/media.ts`. |
| `z-30`, above the header's `z-20` and an action bar's `z-10` | The order matters, the numbers do not. |
| The transition is on the pill only, with `motion-reduce:transition-none` | Keep the reduced-motion twin. The timing is free. |
| `bg-card`, the colors, the icons, the pill's size, the label's words | Free, within the theme tokens and the 64px column. |
| The focus ring on the pill (`group-focus-visible:`) and not on the link | Free, but a keyboard user must see focus somewhere: the link itself has `outline-none`. |

### The active state

```ts
const activeOptions = (section: Section) => ({ exact: section.to === '/', includeSearch: false });
```

- `includeSearch: false`: the search never decides. `/items?show=done` lights Items.
- `exact: false`: `/items/new` lights Items.
- `exact: true` for `/` only: Home is lit on `/` and nowhere else. If your app has no section at
  `/`, every section uses `exact: false`.

What the installed router (1.172.1) does without the option was tried in Chromium on 30 December
2026, with a build of the reference app that passes none: the same item was lit on `/`, `/?x=1`,
`/items`, `/items?show=done`, `/menu`, `/menu/appearance` and `/menu/info`. It matches a path
prefix only at a `/`, so Home is not lit on `/items`, and it compares only the search keys the
link itself carries, and these links carry none. So today the option changes nothing here. It is
kept because it says the intent, and because the default stops being enough the day a bar link
carries a search of its own (`search={…}`, as the bar links of xcats did): such a link is then
lit only while the URL holds the same values. That last part, and that an exact link without
`includeSearch: false` goes dark on `/?x=1`, is read from the router's source
(`resolveIsActive` in `@tanstack/react-router`), not tried.

### When the first section has screens below it

Rule 18. The reference's Home has none: its big button leads to `/items/new`, which lights Items.
An app whose first section is a list with a screen for each entry is the other case, and a common
one. Its first section gets a path, and `src/routes/_app/index.tsx` only redirects:

```tsx
import { createFileRoute, redirect } from '@tanstack/react-router';

/** `/` has no section of its own: it goes to the first one. */
export const Route = createFileRoute('/_app/')({
  beforeLoad: () => {
    // replace: Back must not land on `/` and bounce forward again
    throw redirect({ to: '/counters', replace: true });
  },
});
```

What goes with it:

- The section's row in `SECTIONS` has `to: '/counters'`, and its screens live under that path
  (`/counters/$counterId`). No row has `to: '/'`, so `activeOptions` gives every link
  `exact: false`, and the router lights the first section on its sub-screens as on any other.
  Nothing sets `aria-current` by hand.
- `notFoundComponent` in the root route goes straight there: `<Navigate to="/counters" replace />`.
- The manifest's `start_url` and `id` stay `/` ([pwa.md](pwa.md)). The installed app opens at `/`
  and the redirect takes it on; `id` never changes.
- `sectionOfPath` needs no change: a path it does not know still belongs to the first section.

This is xcats' route file, with its section's name changed; xcats ran it in TanStack Start's SPA
mode with `start_url` at `/` and the unknown-path redirect above. The reference has no such route
at `/`, so its checks do not cover it. The same `beforeLoad` form is the reference's moved-screen
route, `src/routes/_app/menu_.theme.tsx`, which they do cover. The trial app met this case before
the rule existed and set `aria-current` by hand; that is the way not to take, because it leaves
two things deciding which link is lit.

### The space the bar takes

`reference/src/css/index.css`:

```css
:root {
  --bottom-nav-height: 4rem;
  --bottom-nav-space: calc(var(--bottom-nav-height) + 1px + env(safe-area-inset-bottom));
}

@media (min-width: 48rem) {
  :root {
    --bottom-nav-space: 0px;
  }
}
```

Two variables with two jobs. `--bottom-nav-height` is the row, used by the links.
`--bottom-nav-space` is everything the bar covers: the row, its 1px border and the safe area. It is
`0px` where there is no bar: from `md` up, and on a full-screen task, where the shell sets it on its
root element (`data-full-screen:[--bottom-nav-space:0px]` in `reference/src/ui/app.tsx`).

Load-bearing: the `1px` is the bar's `border-t`. Change the border and you change this line. And
write `0px`, not `0`: the value is used inside `calc()`, where a bare `0` is invalid.

Who reads `--bottom-nav-space`:

- `<main>` in the shell: `pb-(--bottom-nav-space)`, so the last row is never under the bar.
- `ActionBar` (`reference/src/ui/action-bar.tsx`): `sticky bottom-(--bottom-nav-space)`, so the big
  button sits on top of the bar, and directly on the screen's edge where there is no bar.
- The toast region in `reference/src/routes/__root.tsx`:
  `bottom-[calc(var(--bottom-nav-space)+0.75rem)] md:bottom-4`.

Anything new that is pinned to the bottom of the screen uses the same variable.

### Hiding the bar

The shell renders the bar and the header unless the current route is a full-screen task:
`{!fullScreen && <SectionNav counts={counts} />}`, with `fullScreen` from `useFullScreenTask()`
(see `app-shell.md` for the flag). The bar is not hidden by CSS for this, it is not rendered.

On a sub-screen the bar stays. Only the app header gives way to the screen's own header on phones.

### The header

In `reference/src/ui/app.tsx`. Classes:

```
sticky top-0 z-20 flex shrink-0 items-baseline gap-3 border-b bg-background
-mr-[env(safe-area-inset-right)] -ml-[env(safe-area-inset-left)]
pt-[max(0.75rem,env(safe-area-inset-top))] pb-3
pr-[calc(1rem+env(safe-area-inset-right))] pl-[calc(1rem+env(safe-area-inset-left))]
md:pr-[calc(1.25rem+env(safe-area-inset-right))] md:pl-[calc(1.25rem+env(safe-area-inset-left))]
max-md:data-below:hidden
```

- It shows the app's name and, beside it in small muted text, the current section's name.
- **One `h1` per screen.** On a hub the app name is the `h1`. On a screen below a section the
  screen's own header has the `h1`, so the app name becomes a `p`.
- `pt-[max(0.75rem,env(safe-area-inset-top))]`: here `max()` is right. The header needs its normal
  padding on a phone without a notch, and the notch's height where that is larger.
- `max-md:data-below:hidden`: on phones a screen below a section hides the app header and shows its
  `ScreenHeader` in the same place. From `md` up both show: the app header on top, the screen's
  header below it, no longer sticky (`md:data-[leave=back]:static` in
  `reference/src/ui/screen-header.tsx`).
- `sticky`, not `fixed`: it takes its own room in the flow, so nothing has to be padded for it.
- The negative side margins and the `calc()` paddings: the body pads the page by the side safe
  areas, and a sticky header sits inside that padding. The margins take the header back out to the
  screen's edges, like the fixed bar, and the paddings keep its content clear of the notch. Its
  side padding is 1rem (1.25rem from `md`) plus the inset. On a phone held upright the insets are
  0 and this is plain `px-4`. `ScreenHeader` does the same with 0.5rem. Checked with emulated
  insets in Chromium only; see `mobile-and-ios.md`.

### Desktop: the menu button and the drawer

`SectionMenu` in the same file. The shell renders it only when the desktop media query matches:
`{desktop && <SectionMenu counts={counts} />}`. The bar is hidden with CSS (`md:hidden`); the menu
button is not rendered on phones at all, so no drawer is mounted there.

- The trigger is a ghost icon button with `MenuIcon` and an `aria-label`, at the start of the
  header (`-ml-2 self-center`). It is drawn at 32px to sit in the header's line, and `TAP_AREA`
  makes its target 48px for a finger on a tablet (`mobile-and-ios.md`, rule 11).
- The drawer is the vaul wrapper with `direction="left"` (see `sheets-and-dialogs.md`). It is
  controlled (`open`, `onOpenChange`), because each link closes it: `onClick={() =>
  setOpen(false)}`. The overlay and Escape close it too, and focus returns to the menu button.
- Inside: the app's name as the `DrawerTitle`, an `sr-only` `DrawerDescription`, then a second
  `<nav aria-label>` with the same `SECTIONS` as rows.
- A row is 44px tall (`h-11`), fully rounded, icon 20px beside a 15px label. Active: the whole row
  gets `bg-primary/22`. Hover: `hover:bg-foreground/6`, which in Tailwind v4 only applies where the
  pointer can hover, so a tap leaves no wash behind; `active:bg-foreground/6` beside it is what a
  finger on a tablet gets. The count badge moves to the row's end (`variant="secondary"`,
  `ml-auto`).
- The drawer's content pads itself by the safe areas:
  `pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]`. A
  tablet in landscape is wider than `md` and can have insets.
- The rows use `section.desktop?.icon ?? section.icon` and `sectionTitle(t, section, true)`. The
  header's section name uses the same helper, so both say "Settings".

`DESKTOP` is `'(min-width: 48rem)'`, the same width as Tailwind's `md:`. CSS decides what is only a
different look (`md:hidden`); `useMediaQuery(DESKTOP)` decides where two different components
render (a bar or a drawer, a sheet or a dialog). Keep the two in step: one constant, one
breakpoint.

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `src/ui/const/sections.ts` | Changed: the rows, to your sections | The table |
| `src/ui/types/sections.ts` | Changed: without `countLabel`, when no section counts anything | Its type |
| `src/ui/util/sections.ts` | As it is | Section of a path, below a section, the name on screen |
| `src/ui/section-nav.tsx` | Changed: without the counts, when no section counts anything | `SectionNav` (the bar), `SectionMenu` (the drawer), `activeOptions` |
| `src/ui/const/tap-target.ts` | As it is | `TAP_TARGET`, the four tap classes |
| `src/ui/app.tsx` | As a model | The header, `<main>` and its padding, where the bar is left out |
| `src/css/index.css` | As it is | `--bottom-nav-height`, `--bottom-nav-space` |
| `src/ui/const/media.ts`, `src/ui/use-media-query.ts` | As it is | The one breakpoint |
| `src/ui/action-bar.tsx` | As it is | A bar that sits above the bottom bar |
| `src/components/ui/drawer.tsx` | As it is | The drawer the menu uses |
| `src/components/ui/badge.tsx` | Not taken: `shadcn add` writes yours | The count on a bar item |
| `src/ui/__tests__/sections.test.ts` | Changed: the names of your sections | The limits, as a test |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| A strip of page, about 59 points tall, under the bar in the installed iPhone app | Status bar style `black-translucent`, not the bar. The first fix changed the shell from `h-dvh` to `fixed inset-0` and changed nothing | `mobile-and-ios.md`, "The status bar trap" |
| The fifth item clipped at 320px | Horizontal padding on each link | Rule 11 |
| Bar links could be selected, long-pressed into a preview, dragged | The bar had been a tab list styled by a `[role="tab"]` rule; the links that replaced it did not match | Rule 12: the link carries its own tap classes |
| `!important` warnings from the linter on every pull request | Bar styles fighting a copied tab-trigger class | Rule 16 |
| A dialog opened too high, partly under the status bar, on iPhone | It was rendered inside a bar with `backdrop-filter` | Rule 17 |
| A new section missing from one of the places that listed sections | No table | Rule 1 |
| The first section's link was dark on that section's own sub-screens | The section was at `/`, and no path is below `/` for the router's active check | Rule 18: a path of its own, `/` redirects |
| The desktop navigation was rebuilt three times in two weeks (sidebar, drawer, renamed item) | Its shape was never settled with the owner | Rule 14 is the settled answer. For anything beyond it, ask the owner before building |

## What to re-check because tools change

- **`activeOptions` and `aria-current`.** Check that the router still sets `aria-current="page"` on
  an active `Link` and what the option names are. The navigation skill ships with the router:

  ```sh
  find node_modules/.pnpm -path '*router-core/skills*' -name SKILL.md | grep navigation
  ```

  In a browser, open a sub-screen and a filtered list and look for the attribute on the bar's link.
- **Tailwind's arbitrary variants.** `aria-[current=page]:`, `group-aria-[current=page]:`,
  `h-(--bottom-nav-height)` and `pb-(--bottom-nav-space)` are Tailwind v4 forms (verified with
  4.3.5). After an upgrade, check the built CSS still has them: build, then search the stylesheet in
  `dist/client/assets/` for `aria-current` and `bottom-nav-space`.
- **`hover:` behind `@media (hover: hover)`.** This is Tailwind v4's default. If a future version
  changes it, the drawer's rows need the media query written out.
- **The drawer.** vaul is not maintained; see `sheets-and-dialogs.md` for what to compare before
  choosing it again.
- **On a real iPhone**, in Safari and installed, in portrait and landscape: the bar's background
  reaches the bottom edge, the labels clear the home indicator and nothing shows under the bar. In
  landscape a notched iPhone is wider than `md`, so it shows the header and no bar: there the
  header's line must reach both edges and its content clear the notch. The bar's own side padding
  is for a narrower phone with a cutout. Nobody has checked the reference app on an
  iPhone. The bar's values come from code that ran on the owner's phone in xcats (the row, the
  bottom padding, the tap rules) and in lembrar (the fixed position, the side padding).
- **At 320px in every language you ship.** The test only reads the English names.

## Where it came from

- The look (pill, one-word label, 22% primary): xcats. Links in place of tabs, `activeOptions`, the
  tap rules: xcats PR #36. Five items and no side padding: xcats PR #83.
- The fixed position, the height variable and the left and right safe areas: lembrar.
- The sections table, `--bottom-nav-space` beside `--bottom-nav-height`, and `exact` for `/`: new in
  the reference app. xcats had no section at `/` and used `exact: false` throughout.
- Rule 18 and the redirect at `/`: xcats' `src/routes/_app/index.tsx`. Made a rule after the trial
  port of 30 December 2026, whose list was at `/` with a screen below it.
- The left drawer on desktop: xcats PR #59; "Settings" there: xcats PR #88. Confirmed by the owner
  for new apps.
- The gap under the bar: xcats PR #25 (wrong diagnosis) and PR #31 (the fix).

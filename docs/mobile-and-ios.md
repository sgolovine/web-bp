# Mobile and iOS

## What it is and when you need it

This guide holds the details that exist only because the app runs on a phone, and mostly on an
iPhone with the app added to the Home Screen: the head tags, safe areas, the status bar, the
keyboard, taps, text fields, motion, and what iOS does to stored data.

None of it shows in a desktop browser at 375px. That is the reason for this guide. Every agent
that worked on lembrar and xcats tested in desktop Chromium, while the owner's real device is an
iPhone with the app installed.

Start from the symptom if you have one:

| What you see on the phone | Go to |
| --- | --- |
| A strip of empty page under the bottom bar, installed app only | The status bar trap |
| Content under the notch or the home indicator; a bar whose color stops short of the edge | Safe areas |
| The bottom of the screen is cut off, or a full-height layout is too tall | Heights |
| The page zooms when a text field is tapped | Text fields |
| The main button is hidden behind the keyboard | The keyboard |
| A gray flash on tap; a label gets selected on a long press; a link opens a preview | Taps |
| A row stays highlighted after a tap | Hover |
| A sheet opens in the wrong place | `sheets-and-dialogs.md`, rule 6 |
| Saved data is gone after a week or two; data missing after installing | Storage on iOS |
| A change to a head tag or the manifest has no effect | It is read at install: remove the icon and add it again |

**Nobody has run the reference app on an iPhone.** What is written here comes from code that ran
on the owner's phone in xcats and lembrar, and each section says which. Before you tell the owner
something works on iOS, either they have seen it on the phone or you say it was not checked.

## The rules

1. **`apple-mobile-web-app-status-bar-style` is `default`. Never `black-translucent`.** With it an
   installed iOS app gets a viewport short by the top safe area, and a gap that tall appears under
   the bottom bar.
2. **The viewport tag has `viewport-fit=cover`, and each bar pads itself with
   `env(safe-area-inset-*)`.** The page then reaches the screen's edges, and a bar's background
   runs under the home indicator while its content stays clear of it.
3. **Never disable zoom.** No `user-scalable=no`, no `maximum-scale`. People need pinch zoom. The
   zoom these were meant to stop is fixed by rule 6.
4. **Size with `dvh`, never `vh`.** On a phone `100vh` is the height with the browser's bars
   hidden, so it is taller than what the user sees while they show.
5. **Pad with `max(<normal padding>, env(…))` when the element needs padding anyway, and with bare
   `env(…)` when it should add nothing on a phone without an inset.**
6. **Text fields are 16px on phones.** iOS Safari zooms the page into a focused field with smaller
   text and does not zoom back out.
7. **Controls are tap targets; content stays selectable.** A button or a navigation link gets
   `touch-action: manipulation`, no text selection, and for links no callout and no drag. Never
   put `user-select: none` on `body`: people copy text.
8. **No tap highlight, and every control shows its own pressed state.** The gray flash is turned
   off once, on `body`. That removes the only feedback the browser gave, so each control has an
   `active:` style.
9. **Hover styles apply only where a pointer can hover.** Otherwise a tapped row keeps its hover
   look until the next tap elsewhere.
10. **A bar at the bottom of a screen with a text field lifts itself above the keyboard.** iOS
    keeps the page's layout under the keyboard, so a bar at the bottom would sit behind it.
11. **Tap targets are at least 44px.** Icon buttons take `size="icon-xl"` on `Button`, which is
    44px; rows are 56px or more. A control that must be drawn smaller keeps its look and grows
    its target: `TAP_AREA` in `reference/src/ui/const/tap-target.ts` adds 8px on every side with
    an `::after`, as the generated toast does for its close button. A finger is less exact than
    a pointer, and a missed tap reads as an app that did not answer.
12. **Everything that moves has a reduced-motion answer.** Usually no motion or a fade. That
    includes what a generated component or a library animates: the user's setting does not care
    who wrote the animation.
13. **The app must start cleanly with empty storage at any time.** Safari can delete a site's data
    after seven days without a visit, and the installed app starts with a storage of its own. Tell
    iPhone users to install first, and ask the browser to keep the data after the first action
    worth keeping.
14. **Let the platform say what it can do.** Use media queries, `env()` and `dvh`. Read the user
    agent for one thing only, which install steps to show, because no API tells.
15. **Test on a real iPhone, in Safari and installed, and say what was not checked.** Use the
    checklist at the end.

## How it works

### The head tags

In `head()` of `reference/src/routes/__root.tsx` (how `head()` works is in `app-shell.md`):

| Tag | Value | Why | Load-bearing |
| --- | --- | --- | --- |
| `viewport` | `width=device-width, initial-scale=1, viewport-fit=cover` | `cover` lets the page under the notch and the home indicator, and makes `env(safe-area-inset-*)` non-zero | Yes |
| `description` | one sentence about the app | What a search result or a shared link shows under the name | The value is free |
| `mobile-web-app-capable` | `yes` | Installed mode in Chrome on Android. The manifest's `display` says the same | Keep |
| `apple-mobile-web-app-capable` | `yes` | Standalone mode from the iOS Home Screen | Yes |
| `apple-mobile-web-app-status-bar-style` | `default` | See the next section | Yes: must be `default` or `black` |
| `apple-mobile-web-app-title` | the app's name | The name under the Home Screen icon | The value is free |
| `theme-color`, twice, with `media` | the theme's background, light and dark | The color of the browser's bars. Written as JSX in the document, and kept current by `ThemeColorMeta` (see `styling-and-themes.md`) | Two tags, yes |
| `link rel="apple-touch-icon"` | `/apple-touch-icon.png` | iOS takes the Home Screen icon from this link, not from the manifest | Yes |
| `link rel="manifest"` | `/manifest.webmanifest` | `display: standalone`, `orientation: any` (see `pwa.md`) | Yes |

What is left out on purpose: `user-scalable=no` and `maximum-scale` (rule 3).

What is not there and was never tried: `interactive-widget=resizes-content` in the viewport tag.
It makes the keyboard resize the page in Chrome on Android. Neither app had it. If Android matters
to your app, try it on an Android phone together with the action bar (see "The keyboard").

**iOS reads the `apple-*` tags and the manifest when the app is added to the Home Screen.** After
changing one, remove the icon and add it again, or you will keep seeing the old behavior and
conclude the change did nothing.

### The status bar trap

The best-documented bug in either app, and the one most likely to be reintroduced, because
`black-translucent` looks like the "modern" choice: it lets the app's color run under the status
bar.

- **Symptom.** In the installed iPhone app only, a strip of empty page sits under the bottom bar,
  which makes the bar look far too tall. On the phone where it was measured the strip was about
  59 points: the height of the top safe area. Safari shows nothing wrong. Desktop shows nothing
  wrong.
- **Cause.** With `black-translucent`, an installed app draws under the status bar, but iOS reports
  a viewport that is short by the top safe area and places it from the top of the screen.
  Everything sized to the viewport ends that far above the bottom.
- **The wrong fix.** The first attempt (xcats PR #25) blamed `dvh` and changed the shell from
  `h-dvh` to `position: fixed; inset: 0`. Nothing changed, because both are sized to the same short
  viewport.
- **The fix.** One attribute (xcats PR #31): an opaque status bar style. lembrar had used `default`
  from the start with the same bottom bar and never had the bug. Comparing the two apps' head tags
  is what found it.
- **What it costs.** The status bar is not see-through. The page starts below it.
- **How sure.** The cause was deduced from the owner's screenshot and the comparison, and merged
  without a device test. The gap was not reported again. It has not been re-measured here.

The line in the root route carries a comment saying this. Keep the comment when you port it.

The general lesson: for a layout bug that shows only in the installed iOS app, compare the head
tags and the manifest with an app that works, before touching any layout CSS.

### Safe areas

Who pads what in the reference app:

| Edge | Element | Classes | File under `reference/src/` |
| --- | --- | --- | --- |
| Top | App header | `pt-[max(0.75rem,env(safe-area-inset-top))]` | `ui/app.tsx` |
| Top | Screen header | `pt-[env(safe-area-inset-top)]`, and `md:data-[leave=back]:pt-0` | `ui/screen-header.tsx` |
| Top and bottom | Section menu drawer | `pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]` | `ui/section-nav.tsx` |
| Bottom | Bottom bar | `pb-[env(safe-area-inset-bottom)]` | `ui/section-nav.tsx` |
| Bottom | Action bar | `pb-[max(0.75rem,calc(env(safe-area-inset-bottom)-var(--bottom-nav-space)))]` | `ui/action-bar.tsx` |
| Bottom | Footer of a bottom sheet | `pb-[max(1rem,env(safe-area-inset-bottom))]` | `ui/responsive-sheet.tsx`, `ui/screen-actions.tsx` |
| Bottom | Confirmation on phones | `max-md:pb-[max(1rem,env(safe-area-inset-bottom))]` | `components/ui/alert-dialog.tsx` |
| Bottom | Toasts | through `--bottom-nav-space` | `routes/__root.tsx` |
| Left and right | `body` | `padding-left` and `padding-right: env(…)` | `css/index.css` |
| Left and right | Bottom bar | `pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]` | `ui/section-nav.tsx` |
| Left and right | App header | `-ml-[env(safe-area-inset-left)] pl-[calc(1rem+env(safe-area-inset-left))]`, the same on the right, and `1.25rem` from `md` | `ui/app.tsx` |
| Left and right | Screen header | The same, with `0.5rem` | `ui/screen-header.tsx` |

The two idioms of rule 5, with one example each:

- The app header needs 0.75rem above its title on any phone, and the notch's height where that is
  more: `max(0.75rem, env(safe-area-inset-top))`.
- The bottom bar should be exactly its 4rem row on a phone with no home indicator:
  bare `env(safe-area-inset-bottom)`.

Load-bearing:

- **The padding is on the element that has the background.** Pad the bar, not a wrapper around it
  and not its children. Then the bar's color fills the area under the home indicator.
- **A `position: fixed` element is outside the body's side padding.** It pads left and right
  itself. That is why the bottom bar has all three.
- **A bar in the flow steps out of the body's side padding.** The two headers are `sticky`, so
  they sit inside that padding, and their bottom line would stop short of the screen's edge
  beside the notch. Each takes a negative margin of the inset on both sides and adds the inset to
  its own padding: the line crosses the whole screen and the title stays where it was. Where the
  insets are 0, which is every phone held upright, both come to nothing.
- **Use `env()` with `viewport-fit=cover` or not at all.** Without the tag every inset is 0.
- **Inside `calc()`, a variable that can be zero is written `0px`.** See `--bottom-nav-space` in
  `navigation.md`.

With an opaque status bar the page of an installed app starts below the status bar, so in portrait
the top inset is 0 there. The top padding stays in the code: it costs nothing, and it is right
wherever an inset does appear.

Where the apps differed: xcats did not handle the left and right insets, so in landscape its
header and bar ran under the notch. lembrar padded all four sides. The reference app pads left and
right on the body, on the fixed bar and on the two headers.

How far this was checked: in Chromium, with the insets of a notched phone on its side emulated
(the DevTools protocol's `Emulation.setSafeAreaInsetsOverride`, 47px left and right at 844 by
390). The headers span the full width, their content starts where the page's content does, and
nothing scrolls sideways. Nobody has looked on a phone, so landscape is on the checklist. Note
that a notched iPhone on its side is wider than `md`, so it shows the desktop layout: no bottom
bar, and the screen's header below the app's.

### Heights

- `min-h-dvh` on `<body>` and on the shell: at least the visible screen.
- `h-dvh` on the shell when a full-height page is inside (see `screens.md`).
- `max-h-[calc(100dvh-6rem)]` on a bottom sheet, `max-h-[calc(100dvh-4rem)]` on a dialog.
- `min-h-svh` on the hero of the first-visit page (`reference/src/ui/landing/landing.tsx`). `svh`
  is the screen with the browser's bars showing, the smallest it gets. A hero sized with it has its
  buttons in view at once and does not jump when the bars hide.

The reference app uses no `vh` and no `h-screen`. Check yours with
`grep -rnE '[0-9]vh|h-screen' src/`; in the reference app the only match is a comment.

### Taps

Two places set the rules. In the base layer of `reference/src/css/index.css`:

```css
body {
  -webkit-tap-highlight-color: transparent;
}
button {
  touch-action: manipulation;
  -webkit-user-select: none;
  user-select: none;
}
```

And on every link or label that is a control, since the `button` rule does not reach an `<a>` or
a `<label>`. One constant holds the classes, `TAP_TARGET` in
`reference/src/ui/const/tap-target.ts`:

```
touch-manipulation select-none [-webkit-touch-callout:none] [-webkit-user-drag:none]
```

| Declaration | What it stops |
| --- | --- |
| `-webkit-tap-highlight-color: transparent` | The gray flash iOS paints over a tapped element |
| `touch-action: manipulation` | The wait for a second tap (double-tap zoom) before a tap counts |
| `user-select: none`, with the `-webkit-` prefix | A long press selecting a control's label |
| `-webkit-touch-callout: none` | The preview and share sheet iOS opens on a long-pressed link |
| `-webkit-user-drag: none` | Dragging a link like a link |

Load-bearing: the element that is tapped carries the rules. When xcats replaced its tab list with
links, the rules stayed behind on a `[role="tab"]` selector that no longer matched anything, and
the bar's items could be selected, previewed and dragged.

Who carries `TAP_TARGET` in the reference app:

| Element | File under `reference/src/ui/` |
| --- | --- |
| The section links, in the bar and in the desktop drawer | `section-nav.tsx` |
| Rows that are links or buttons (`ROW`: hub links, action rows) | `rows.tsx` |
| Rows that are labels (a switch row, a radio row, a theme card) | `rows.tsx`, `appearance.tsx`, `language-list.tsx`, `screen-actions.tsx` |
| The rows of the Items list | `items.tsx` |
| `BigButton`, which is an `<a>` wherever it leads to a screen (`render={<Link … />}`) | `big-button.tsx` |

When you add a control that is a link or a label (a row, a card, a button rendered as a link),
give it `TAP_TARGET`: app chrome is a control. A link inside running text stays a link, and text
the user may want to copy stays selectable.

Not confirmed on a device. The classes were ported from the section links of xcats; on the rows
and the big button nobody has long-pressed one on an iPhone. Chromium shows the computed
`touch-action`, `user-select` and `-webkit-user-drag` on each element and has no
`-webkit-touch-callout`, so the link preview is the part to try on a phone.

Pressed states: rows have `active:bg-accent`, also the rows that are a `<label>` around a switch
or a radio; buttons move down a pixel (`active:not-aria-[haspopup]:translate-y-px` in the
generated button); a bar item's icon and label go from muted to the full text color
(`active:text-foreground`), and a link in the desktop drawer the look of its hover. These were
seen in Chromium with the pointer held down. Whether iOS shows `:active` on a `<label>` was not
tried on a phone.

### Hover

Tailwind v4 compiles `hover:` inside `@media (hover: hover)`, so `hover:bg-accent` does nothing on
a touch screen and cannot stick. This is why the code can write `hover:` freely. Two things to
keep in mind:

- Hand-written CSS does not get this for free. Wrap `:hover` rules in `@media (hover: hover)`.
- Every `hover:` on something tappable has an `active:` beside it, or a finger gets no feedback.

Check it after a Tailwind upgrade: build, then
`grep -c 'hover:hover' dist/client/assets/*.css` should print more than 0.

### Text fields

The generated `Input` and `Textarea` (`reference/src/components/ui/input.tsx`, `textarea.tsx`)
have `text-base … md:text-sm`: 16px on phones, 14px from `md` up. Each has a comment saying why.

- Keep that pair on any new field, including a number field or a search box you style yourself.
- Do not "fix" the size to match a smaller design on phones. The zoom is the cost.
- A native `<select>` zooms like an input. The select in the reference app is the UI SDK's, whose
  trigger is a button with 14px text; that it does not zoom has not been checked on a phone.

Set the keyboard while you are there, as `reference/src/ui/new-item.tsx` does: `enterKeyHint`
(what the Return key says), `autoCapitalize`, `autoComplete`, and `inputMode` for numbers and
codes. The hint must say what the key does: Enter in a one-line field submits its form, so that
field says `done`, and a `<textarea>`, where the key adds a line, sets none. Fields in a form are
48px tall (`h-12`) for a thumb.

### The keyboard

On iOS the on-screen keyboard covers the bottom of the page; the layout does not shrink. A bar at
the bottom of the screen ends up behind it.

`ActionBar` (`reference/src/ui/action-bar.tsx`) calls `bindAvoidKeyboard(element)` from
`@ui-sdk/core` in an effect and returns its cleanup. While the keyboard is open the helper moves
the bar up to just above it and sets `data-keyboard` on it.

Load-bearing:

- **`data-keyboard:pb-3`.** With the keyboard open there is no home indicator under the bar, so the
  safe-area padding is dropped.
- **No transition on the bar's `translate`.** The helper moves it every frame while scrolling; a
  transition would make it trail.
- **The helper owns the element's `translate`.** Do not set one yourself on the same element.

Where the browser resizes the page for the keyboard, nothing is covered and the helper moves
nothing. The UI SDK documents this in the installed package:
`node_modules/@ui-sdk/react/docs/core.md`, "Keep a Bar Above the Keyboard".

A drawer with a text field has its own trap, focus raising the keyboard as the sheet opens: see
`sheets-and-dialogs.md`.

Source: lembrar's answer bar used the same helper on the owner's phone. In the reference app it has
not been seen working on a device.

### Reduced motion

With Reduce Motion on (`prefers-reduced-motion: reduce`), movement goes: slides, zooms, spins and
changes of size. A change of color or opacity may stay, because it helps the user follow what
happened. Every animation in the reference app has its answer:

| Animation | Reduced-motion answer | File under `reference/src/` |
| --- | --- | --- |
| The pill behind the active section's icon | `motion-reduce:transition-none` | `ui/section-nav.tsx` |
| The fade between two states in one cell | `motion-reduce:transition-none` | `ui/item-detail.tsx` |
| The "Marked done" pill fading in | `motion-reduce:animate-none` | `ui/item-detail.tsx` |
| The confirmation: sliding up on phones, zooming from `md` up | `motion-safe:` on the slide and on the zoom; the fade stays | `components/ui/alert-dialog.tsx` |
| The dialog's zoom | `motion-safe:` on the zoom; the fade stays | `components/ui/dialog.tsx` |
| A drawer sliding in and out | A 150 ms fade, in plain CSS | `css/index.css` |
| The accordion's panel growing | `motion-safe:` on the animation, so it opens at once | `components/ui/accordion.tsx` |
| The select's popup sliding and zooming | `motion-safe:` on both; the fade stays | `components/ui/select.tsx` |
| A toast sliding up and away | `motion-reduce:transition-none`: there and gone at once | `components/ui/toast.tsx` |
| The switch's thumb sliding across | `motion-reduce:transition-none` | `components/ui/switch.tsx` |
| A spinner | `motion-safe:animate-spin`, or `motion-reduce:animate-none` | `components/ui/toast.tsx`, `ui/language-list.tsx`, `ui/update-sheet.tsx` |
| The scroll to the install steps on the first-visit page | `behavior: 'auto'` when the query matches | `ui/landing/landing.tsx` |
| A `Button` going down one pixel while it is pressed | Stays: it is the answer to the press, under the finger, and one pixel | `components/ui/button.tsx` |

Three patterns cover them:

- **Something that must still be seen to arrive:** put the movement behind `motion-safe:` and keep
  a fade, as the alert dialog does. tw-animate-css builds one animation from several classes, so
  taking away `zoom-in-95` or `slide-in-from-bottom` leaves `fade-in-0` working.
- **Something that only decorates:** `motion-reduce:transition-none` or
  `motion-reduce:animate-none`.
- **Motion started from script:** ask first. The query is a constant, `REDUCED_MOTION` in
  `reference/src/ui/const/media.ts`:

  ```ts
  const reduced = window.matchMedia(REDUCED_MOTION).matches;
  install.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  ```

The generated components (`dialog.tsx`, `accordion.tsx`, `select.tsx`, `switch.tsx`, `toast.tsx`)
come from shadcn without these answers. Each carries a local change with a comment, so look at
`git diff` after `shadcn add` writes one again. The drawer is the hard case, because its slide
belongs to vaul and no class can change it: see "Reduced motion in the drawer" in
`sheets-and-dialogs.md`.

What still moves, on purpose: a sheet follows the finger while it is dragged and settles back when
it is let go short of closing, and a button shifts by one pixel while it is pressed.

All of it was checked in Chromium with reduced motion emulated, and not on an iPhone.

Smoothness is a separate subject. WebKit drops frames where Chromium does not, most of all under a
`backdrop-filter` over moving content; see `performance.md`.

### Storage on iOS

Three facts shape the app:

1. **Safari on iOS can delete everything a site's scripts stored** (`localStorage`, Cache Storage,
   the service worker) after seven days of Safari use without a visit to the site.
2. **An app added to the Home Screen has its own storage, separate from Safari's**, and in practice
   is spared the seven-day rule.
3. **iOS has no install prompt.** There is no event to catch and no button to show. The user must
   find Share, then Add to Home Screen.

What the app does about them:

| Measure | Where | Why |
| --- | --- | --- |
| The first-visit page shows the iPhone install steps, with a note to install first | `reference/src/ui/landing/landing-install.tsx` | What a user does in Safari does not carry over to the installed app (fact 2) |
| An install hint on Home, in Safari on iOS only, until closed | `reference/src/ui/install-hint.tsx` | Facts 1 and 3 |
| `navigator.storage.persist()` after the first action worth keeping, never at launch | `requestPersistentStorage` in `reference/src/store/util/persist.ts`, called from `addItem` in `reference/src/ui/app.tsx` | Browsers grant it more readily to a site that was used. The answer is the browser's; the app never depends on it |
| The first-visit page is skipped in the installed app | `reference/src/ui/util/first-visit.ts` | An installed app on iOS always starts with empty storage, so it would always look like a first visit |
| Every loader falls back to a default and never throws | `state-and-storage.md` | Data can be gone at any launch |

Device detection (`reference/src/ui/util/device.ts`), the one place that reads the user agent:

- `deviceOf()`: `'ios'`, `'android'` or `'desktop'`. An iPad reports itself as a Mac, so
  `Macintosh` with `maxTouchPoints > 1` counts as iOS.
- `isIosSafari()`: iOS, has `Safari/` in the user agent, and is not one of the other iOS browsers
  by their tokens (`CriOS`, `FxiOS` and so on). The install hint shows where this is true. That is
  narrower than what iOS allows: since iOS 16.4 another browser can offer "Add to Home Screen" in
  its own Share menu, and the site opens as an app whichever browser added it. The hint stays in
  Safari because that is where its words were tried; see "What to re-check".
- `isInstalledApp()`: `navigator.standalone === true` (iOS) or
  `matchMedia('(display-mode: standalone)').matches`.

Words on screen say "install it as an app" and name the Share button. Never "PWA".

### Testing on a phone

- **A phone on your network can open the dev server** when Vite listens on all addresses
  (`vite dev --host`). It gets the app with no service worker: the dev server registers none, and
  a browser accepts one only over HTTPS or on `localhost`. Layout, taps and the keyboard can be
  checked this way. Install, offline and updates need the deployed site.
- **There is no remote inspector for an iPhone without a Mac.** That is why the dev tools page is
  in every build and is turned on by a setting, never by the environment: it has to work in the
  installed app on the phone (see `settings-and-info.md`).
- **Chromium's device toolbar is a layout check only.** It has no safe areas, no status bar, no iOS
  keyboard, no tap highlight and no storage rules.

### The device checklist

Run it on a real iPhone after a change to head tags, the manifest, the shell, the bars, sheets,
text input or storage. Run all of it twice:

1. **In Safari**, on the deployed URL.
2. **Installed**: Share, Add to Home Screen, open from the Home Screen.

Start each run with no data. For Safari, clear the site's data: on iOS 18 and later, Settings,
Apps, Safari, Advanced, Website Data, find the site, swipe left, Delete; on iOS 17 and earlier the
same under Settings, Safari. For the installed app, delete the icon and add it again; the Safari
setting does not clear it.

At the top of your results write the iOS version, the iPhone model, the URL and the app's version
(Menu, Info). For each item that fails, write what happened.

**Chrome and edges**

- [ ] First open: the first-visit page. Its buttons are in view without scrolling.
- [ ] Installed: no first-visit page; the app opens on Home.
- [ ] Installed: the bottom bar ends at the home indicator. No strip of page under it.
- [ ] The bar's labels clear the home indicator, and the bar's color reaches the bottom edge.
- [ ] The header clears the status bar. The status bar's text is readable in light and in dark.
      Note what color the status bar is.
- [ ] Landscape: the header's title, the menu button and the rows clear the notch, and the lines
      under the headers run from edge to edge. (A notched iPhone on its side is wider than `md`,
      so there is no bottom bar to look at.)
- [ ] On a long screen that scrolls with the page, a tap on the status bar scrolls to the top.
- [ ] Rotate back to portrait: nothing is cut off or left zoomed.

**Taps**

- [ ] Tap rows, buttons and bar items: no gray flash, and each shows a pressed state.
- [ ] Long-press a bar item: no preview, no selection, no drag.
- [ ] Long-press the big button: its label is not selected.
- [ ] Tap a button twice quickly: the page does not zoom.
- [ ] Tap a row, come back: the row is not left highlighted.
- [ ] Pinch zoom works on a page.

**Text and keyboard**

- [ ] New item: tap the name field. The page does not zoom.
- [ ] With the keyboard open, the Save button sits just above it. Close the keyboard: the button
      returns to the bottom, clear of the home indicator.
- [ ] The Return key says what it does.

**Sheets**

- [ ] The info button's sheet rises from the bottom. Its Done button clears the home indicator. A
      drag down closes it. The page behind does not scroll with it.
- [ ] Delete an item: the question rises from the bottom, both answers are in thumb reach, a tap
      outside keeps the item.
- [ ] Items, the menu button, "Delete done": the question comes up above the menu and can be
      answered.
- [ ] Dev tools, Layers, both orders (Dialog first, Drawer first): three layers each, each above
      the last.

**Scroll**

- [ ] Items with a long list: the list scrolls and the count row and the big button stay put.
- [ ] Open an item, go back: the list is where it was.

**Storage and install**

- [ ] Safari: the install hint shows on Home. Close it, reload: it stays closed.
- [ ] Installed: the hint never shows.
- [ ] Add an item in Safari, then install: the installed app starts empty. That is expected; note
      that the first-visit page told you to install first.
- [ ] Clear the site's data, open the site: it starts clean, with no error, on the first-visit
      page.

**Motion**

- [ ] Settings, Accessibility, Motion, Reduce Motion on: a confirmation, a sheet and (on an iPad)
      the menu from the left fade in and out, and each closes by its button, by a press outside
      and by a drag. Nothing slides or zooms. Note what else still moves.

Offline and updates have their own checks in `pwa.md` and `updates.md`.

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `src/routes/__root.tsx` | Not taken: the scaffold wrote yours | The head tags, each with its comment |
| `public/manifest.webmanifest` | Changed: the name, the description, the categories | `display`, `orientation`, colors |
| `src/css/index.css` | As it is | The base layer's tap rules, the body's side padding, `--bottom-nav-space`; in its last block, the drawers with Reduce Motion on |
| `src/ui/const/tap-target.ts` | As it is | The tap rules for a link or a label that is a control |
| `src/ui/section-nav.tsx` | Changed: without the counts, when no section counts anything | Tap rules on links; safe areas on a fixed bar and a side drawer |
| `src/ui/app.tsx` | As a model | Top safe area, with the negative margins |
| `src/ui/screen-header.tsx` | As it is | Top safe area, with `max()` |
| `src/ui/action-bar.tsx` | As it is | The keyboard helper; bottom safe area with and without a bar |
| `src/components/ui/input.tsx`, `src/components/ui/textarea.tsx` | Not taken: `shadcn add` writes yours | 16px on phones |
| `src/ui/new-item.tsx` | As a model | Keyboard attributes on fields |
| `src/components/ui/alert-dialog.tsx` | Not taken: `shadcn add` writes yours | `motion-safe:` and `motion-reduce:` side by side |
| `src/ui/const/media.ts` | As it is | The Reduce Motion query for script |
| `src/ui/landing/landing.tsx`, `src/ui/landing/landing-install.tsx` | As it is | `svh`; the iPhone install steps and the install-first note |
| `src/ui/install-hint.tsx`, `src/ui/util/device.ts` | As it is | The hint, shown in Safari only, and why; device detection |
| `src/store/util/persist.ts` | As it is | Asking the browser to keep the data |
| `src/ui/util/first-visit.ts` | As it is | Why the installed app skips the first-visit page |
| `src/ui/__tests__/device.test.ts` | As it is | User agents the detection is tested with |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| A 59-point strip under the bottom bar, installed iPhone app only | `black-translucent` status bar style | Rule 1 (xcats PRs #25 and #31) |
| The same bug "fixed" by changing the shell's sizing, with no effect | The diagnosis blamed `dvh` | Compare head tags with a working app first |
| A changed status bar tag seemed to do nothing | iOS reads it when the app is installed | Remove the icon and add it again |
| Bar items could be selected, previewed and dragged | Tap rules were on a selector the new elements did not match | Rule 7: the tapped element carries them |
| Header and bar under the notch in landscape (xcats) | Left and right insets not handled | Body and fixed bar pad the sides |
| The line under the header stopped short of the screen's edge beside the notch (reference app, found by reading) | The sticky header sat inside the body's side padding | Negative side margins on the headers, with the inset added to their padding |
| A dialog opened too high on iPhone | It was inside an element with `backdrop-filter` | `sheets-and-dialogs.md`, rule 6 |
| Dragging dropped to 7 or 8 frames a second in WebKit, smooth in Chromium | A blur over animating content, among other causes | `performance.md` |
| A child did not fill its `<button>` in Safari | WebKit does not stretch a button's flex items | `screens.md`, "What broke before" |
| A user's data in Safari was not in the installed app | Separate storage | The install-first note on the first-visit page |
| A switch whose thumb could not be seen when off | A themed control checked in one state only | Look at every control in both states, light and dark |
| Every agent reported "works" from desktop Chromium | No device | Rule 15, and say what was not checked |

## What to re-check because tools change

- **The status bar style, on a current iOS.** The trap was seen in December 2026 on the owner's
  iPhone. If a future iOS fixes the short viewport, `default` is still correct; do not go back to
  `black-translucent` without measuring the installed app on a phone. Also look at what color the
  status bar takes with `default` in light and in dark, and whether it follows `theme-color`:
  nobody has recorded it.
- **The install hint in other iOS browsers.** WebKit's own post on iOS 16.4
  (webkit.org/blog/13878, February 2023) says a third-party browser can offer "Add to Home
  Screen" from its Share menu when Apple has granted it the browser entitlement, and that a site
  whose manifest says `standalone` opens as a web app whichever browser added it. What that post
  does not say, and nobody checked here: which browsers offer it today (Chrome is reported to,
  since 2023), where each keeps its Share menu, and what an in-app browser does. So
  `isIosSafari()` still keeps the hint to Safari. To widen it, install the app from that browser
  on a phone, then take the browser's token off the list in `device.ts` and reword the hint: its
  English text ends "…more safely than Safari does", and the first-visit page's iPhone steps are
  titled "iPhone or iPad · Safari".
- **The seven-day rule and `navigator.storage.persist()`.** Both are WebKit policy and change
  without notice. Search the WebKit blog for "storage policy" and "Home Screen web apps" before
  you repeat the numbers to a user.
- **`bindAvoidKeyboard`.** The UI SDK is a beta (0.1.0-beta.26 here). Read "The Viewport" in
  `node_modules/@ui-sdk/react/docs/core.md` for the installed version: the helper's name, the
  `data-keyboard` attribute and what it does where the browser resizes the page.
- **Tailwind's `hover:` wrapper**, with the `grep` under "Hover".
- **The generated `input.tsx` and `textarea.tsx` after `shadcn add`.** Confirm `text-base` and
  `md:text-sm` are both still there:
  `grep -n 'text-base' src/components/ui/input.tsx src/components/ui/textarea.tsx`.
- **The baseline of the owner's `mobile-native` skill**, where it is installed. It lists the same
  fixes with a symptom table and says to verify on hardware. The reference app differs from its
  baseline in these places:

  | Baseline item | Reference app | Why |
  | --- | --- | --- |
  | `overscroll-behavior: none` on `html` | Not set | The page scrolls here, and the skill says to drop it for a scrolling document. Sheets and the full-height list use `overscroll-contain` |
  | `interactive-widget=resizes-content` | Not set | Neither app had it; untested |
  | `-webkit-text-size-adjust: 100%` | Not written in the app; Tailwind's preflight sets it on `html`, and it is in the built stylesheet | Landscape text size is still on the checklist to look at |
  | `touch-action: manipulation` on every `a` | On `button`, and on each link or label that is a control (`TAP_TARGET`) | A link in running text stays a link |

- **Smoothness of finger-driven motion.** WebKit can cap some animation at 60 frames a second on a
  120 Hz iPhone. This is not part of the baseline. If a drag or a sheet must feel native, the owner
  has a skill for it (`ios-pwa-60fps`); use it for that one interaction.

## Where it came from

- The status bar value `default`, the left and right safe areas, `dvh` everywhere, the keyboard
  helper, the install hint, `persist()` after the first action, the checklist's shape (twice, from
  no data, with versions written down): lembrar.
- The status bar trap and its two pull requests: xcats PRs #25 and #31. xcats ended on `black`; the
  reference app uses lembrar's `default`.
- The tap rules: xcats PR #36. 16px inputs, hover behind a media query, the two safe-area idioms:
  xcats.
- The first-visit page with its install steps and the install-first note: xcats PR #116.
- The `backdrop-filter` and frame-rate findings: xcats PRs #27 and #86.

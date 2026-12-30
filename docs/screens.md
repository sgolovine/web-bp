# Screens

## What it is and when you need it

This guide is the owner's rulebook for what a screen looks like and how it is put together: the
three kinds of screen, the one big button, rows, how few words go on screen, how to keep a screen
from jumping, and how to make a list fill the screen.

Read this when you add a screen, decide where an action goes, build a list or a settings page, or
see one of these: a screen that jumps after a tap, a list with a hard-coded height, a paragraph of
explanation above the content, a row of buttons across the top of a phone screen.

Most rules here were asked for more than once, in two apps. Treat them as the default look of any
app in this family, not as the taste of one project.

The bottom bar and the app header are in `navigation.md`. Sheets and confirmations are in
`sheets-and-dialogs.md`. The Menu's own screens are in `settings-and-info.md`.

## The rules

### Kinds of screen

1. **Each screen does one job, and anything else is a link away.** A new area is a new route, not a
   new panel on a screen that already has one.
2. **No tabs across the top.** No tab list, no row of chips, no row of buttons that switches what
   the page is, and never two or more links side by side across the top of a phone screen: that is
   a tab bar again. The owner asked to move away from top tabs, was shown a row of links in their
   place, and rejected that too.
3. **A section is a hub.** It opens on its main job and links to its other screens with rows.
4. **Below a hub there are two kinds of screen, and the choice is about what leaving costs.** To
   look around or act on a list: a sub-screen, with a back arrow, and the bottom bar stays. For a
   task that leaving throws away (a form, a set of picks): a full-screen task, with a cross, no
   header and no bottom bar.
5. **One header component and one way out.** Every screen below a hub uses `ScreenHeader` and
   `useLeave`. Do not build another bar or another back button.
6. **Every screen has an exit that works whatever else is pending.** A cross never waits for a
   load, a worker or an image. xcats shipped a full-screen flow whose only button was disabled
   until a render finished; when the render never finished the app was frozen until it was killed.

### Actions

7. **One primary action per screen, at the bottom, in thumb reach.** It is always the same
   component, `BigButton` (56px tall, full width), in an `ActionBar`. Asked for four times in one
   day in lembrar, until it became a component.
8. **A disabled button says why in its own label.** "Name it first", not a grayed "Save" with a
   line of help under it. A line that appears under a button moves the screen.
9. **Secondary actions sit behind one menu button on phones and in a toolbar from `md` up.** Both
   are drawn from one list, so an action cannot be added to one and forgotten in the other. Shown
   five designs for this, the owner picked the one with the least on screen.
10. **A toolbar fits on one line at 375px.** When it does not, move something into the menu or to
    its own screen. Never let it wrap or grow.

### Content

11. **Lists are full-width rows.** A name over a short note, a chevron or a switch at the right,
    and the whole row is the target, at least 56px tall.
12. **No border around content on a phone.** The screen's edges are frame enough. Rows run edge to
    edge; from `md` up they become a rounded card in the middle. Taking a border off content was
    asked for three times in one day in lembrar: default to flat.
13. **No paragraphs above the content.** How something works goes behind an info button, one short
    line per rule. Above the content there is room for a status of a few words.
14. **Few words, but always some.** An icon whose meaning is not plain has a label. A dot never
    stands without words. An empty state and a finished state say what comes next.
15. **Hub links say what is happening.** Each has a name and a few live words ("3 to do", "All
    on"), so most visits to a hub end there without opening anything.

### Layout

16. **Nothing moves after an action.** A tap must not push the thing under the thumb somewhere
    else. Four techniques cover it; see below.
17. **A list that fills the screen uses the full-height page recipe, and no height is written
    down.** No `calc(100dvh - 16rem)`, no fixed number of rows. Asked for four times in lembrar
    before it held.
18. **Bars keep one height whatever they hold.** A header is one line. A status has a slot that is
    always there. A bar that grew with every pick once covered the grid it belonged to.
19. **Look at it.** Check every UI change in a browser at 375px and at 1280px, in light and in
    dark, before calling it done. Several of the bugs in this guide were caught only because
    someone looked at a screenshot.

## How it works

### The three kinds of screen

| | Hub | Sub-screen | Full-screen task |
| --- | --- | --- | --- |
| Route file | `_app/items.tsx` | `_app/items_.$itemId.tsx` | `_app/items_.new.tsx` with `staticData: { fullScreen: true }` |
| Top of the screen, phones | App header | `ScreenHeader` with a back arrow, in the app header's place | `ScreenHeader` with a cross |
| Top of the screen, `md` up | App header | App header, then the `ScreenHeader` below it | `ScreenHeader` with a cross |
| Bottom bar | Yes | Yes | No |
| Way out | The bar | `useLeave` | `useLeave`, after asking if something would be lost |
| Use it for | A section's main job | Looking at one thing, a settings page, acting on a list | A form, a flow, anything with a draft |
| Reference | `src/ui/home.tsx`, `src/ui/items.tsx`, `src/ui/menu.tsx` | `src/ui/item-detail.tsx`, the `menu_.*` routes | `src/ui/new-item.tsx` |

### The header of a screen

`ScreenHeader` in `reference/src/ui/screen-header.tsx`. It takes `title`, `leave` (`'back'` or
`'close'`), `onLeave`, an optional `info` slot and children that sit at the end of the bar.

Load-bearing:

- **The inner row is `h-12` and never wraps.** The title is `truncate`. Whatever is added goes in
  the end slot or behind the info button.
- **The leave button is 44px** (`size="icon-xl"`), with an `aria-label`. With `leave: 'close'` the
  type requires `closeLabel` ("Close new item"): a cross with no name is the usual miss.
- **Focus moves to the leave button when the screen mounts**, with `preventScroll: true`. The link
  that led here is gone, so focus needs a home; and without `preventScroll` a deep link would lose
  its restored scroll position.
- **It holds the screen's `h1`.** The app header drops its own `h1` on these screens (see
  `navigation.md`).
- **On phones it is `sticky top-0` and pads the top safe area itself**
  (`pt-[env(safe-area-inset-top)]`), because it stands where the app header stood. From `md` up a
  back-arrow header sits below the app header and is no longer sticky:
  `md:data-[leave=back]:static md:data-[leave=back]:pt-0`.

`SubScreen` in `reference/src/ui/sub-screen.tsx` wraps it for the common case. It **requires**
`rulesTitle` and `rules`, so every sub-screen has its info button, and it has two slots at the end
of the bar: `status` (a few words, like a tally) and `action` (one action, like Delete). The
status `span` is always rendered, so a status that comes and goes moves nothing.

### A full-screen task

`reference/src/ui/new-item.tsx` with `reference/src/routes/_app/items_.new.tsx`.

- The route's flag removes the header and the bottom bar (see `app-shell.md`). The component then
  fills the screen itself: its root is `flex min-h-dvh flex-col`.
- `ScreenHeader` with `leave="close"`. The cross asks before leaving **only if there is something
  to lose and the user has not turned the question off**:
  `typed && asksFirst ? setAsking(true) : leave()`. Nothing typed, no question.
- The draft lives in component state. It is not in the URL and not in storage (see
  `state-and-storage.md`).
- The root is a `<form>` and the big button is `type="submit"`, so Enter and the keyboard's action
  key submit. The name field sets `enterKeyHint="done"` for that reason, and both fields
  `autoCapitalize`.
- Anything that opens on its own, like the update prompt, reads the same flag and stays away from
  a task.

### Leaving

`useLeave(section)` in `reference/src/ui/use-leave.ts` returns the one function every way out
calls: the back arrow, the cross, the navigation after a save or a delete, and a button that
names where to go next, like "Back to Items" on a finished item. It goes back
in history when the router can, and otherwise replaces the entry with the section's hub. The
second case is a screen opened from a link, in a new tab or from a bookmark. Do not call
`history.back()` yourself: there it leaves the app.

Do not make such a way out a `Link` to the hub either. A link pushes a history entry, so Back
returns to the screen just left, and it opens the hub's bare address, without the sort and filter
the user had in its search params. Going back in history restores both, and the list's scroll
position with them.

### The big button and the action bar

`reference/src/ui/big-button.tsx` is a few lines: `Button` with `size="xl"` and `w-full`. The size
lives in the button's variants (`reference/src/components/ui/button.tsx`):

```
xl: h-14 gap-1.5 rounded-xl px-2.5 text-base font-bold ...
```

- **It is a variant, not classes that override one.** That is the styling rule of the family (see
  `styling-and-themes.md`), and it is why `BigButton` omits the `size` prop: there is one size.
- **As a link:** `<BigButton render={<Link to="/items/new" />}>`. The UI SDK's `render` prop puts
  the button's look and behavior on the element you pass. Do not wrap a button in a link. The
  element is then an `<a>`, which the base rule for `button` does not reach, so `BigButton` adds
  `TAP_TARGET` itself.
- **Disabled:** pass `disabled` and `focusableWhenDisabled`. The button then has `aria-disabled`
  and `data-disabled` and no `disabled` attribute, so a screen reader can still reach it and hear
  the reason. Style the state with `data-disabled:`; `disabled:` never applies. The label becomes
  the reason; `aria-label` keeps the action's name and `aria-describedby` points at the reason in
  an `sr-only` span. See the Save button in `new-item.tsx`.
- A disabled primary button is shown muted (`bg-muted text-muted-foreground`), not at half
  opacity, by a compound variant. Half opacity was still too strong at that size.

`ActionBar` in `reference/src/ui/action-bar.tsx` is where the button sits:

```
sticky bottom-(--bottom-nav-space) z-10 mt-auto shrink-0 bg-background px-4 pt-3
pb-[max(0.75rem,calc(env(safe-area-inset-bottom)-var(--bottom-nav-space)))] data-keyboard:pb-3
```

- `mt-auto` puts it at the bottom of a short screen; `sticky` keeps it in view on a long one, on
  top of the bottom bar.
- The bottom padding handles both cases in one line. With a bottom bar, `--bottom-nav-space` is
  larger than the safe area, the `calc()` is negative, and `max()` gives the normal `0.75rem`.
  With no bar (`0px`: desktop, a full-screen task) the action bar pads the safe area itself.
- It lifts itself above the on-screen keyboard on iOS (`bindAvoidKeyboard`; see
  `mobile-and-ios.md`).
- The inner `max-w-xl` keeps the button from stretching across a desktop window.

Free to change: the radius, the font weight, the width cap. Load-bearing: one component, 56px, at
the bottom.

### Rows

`reference/src/ui/rows.tsx`. Two class lists carry the look:

```ts
const ROWS = 'divide-y border-b bg-card md:overflow-hidden md:rounded-xl md:border';
const ROW = `flex min-h-14 w-full min-w-0 items-center gap-3 px-4 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-accent ${TAP_TARGET}`;
```

`TAP_TARGET` (`reference/src/ui/const/tap-target.ts`) is what makes a link or a label behave as a
control on a phone: no text selected by a long press, no link preview. Every row that is tapped
carries it; see "Taps" in `mobile-and-ios.md`.

| Component | What it is | The element that is the row |
| --- | --- | --- |
| `HubLinks`, `HubLink` | A hub's links: icon, name over live status words, optional dot, chevron | The router `Link` |
| `SettingsGroup` | A heading over a group of rows | |
| `SwitchRow` | A setting that is on or off | A `<label>` around the `Switch` |
| `ActionRow` | A row that does something at a tap, with a note that reports how it went | The UI SDK's unstyled `Button` |

There is no component for a row that only shows a fact. The reference had one, `FactRow`, from when
the version was a fact; the version became an `ActionRow`, nothing else called it, and it was
removed. If your app needs one, it is a `div` with the row's size and none of its tap behavior: a
label and a value in `flex min-h-14 items-center gap-3 px-4 py-2`, without `ROW`, because it is not
a target.

Load-bearing:

- **The whole row is the target.** The link, label or button *is* the row. A row with a small
  switch or chevron that alone takes the tap is the mistake this prevents.
- **`min-h-14` (56px), and `min-h-16` on switch and action rows.** A minimum, so a missing note
  does not shrink the row and a long one can grow it.
- **`HubLink` requires `status`.** The type will not let a hub link ship without its live words.
  The status is `truncate`, so a long word cannot add a line.
- **The dot comes with words.** `needsYou` draws the dot `aria-hidden`, adds an `sr-only` phrase,
  and makes the status words bold and colored, so the reason for the dot is always readable.
- **`hover:bg-accent` and `active:bg-accent` together.** Hover only applies where a pointer can
  hover; `active:` is the pressed state a finger gets.
- **A row does one thing.** The whole row is the target, so it has one action. When a row
  seems to need a second one (tap to count, and a chevron that opens the thing), the row opens
  the thing and the second action goes on the screen it opens. A trial app split such a row
  into two targets instead, each 56px tall; do not, unless the owner asks for it. This is the
  default and the owner has not confirmed it ([maintaining.md](maintaining.md), "Waiting for
  the owner"): say in your plan that you take it.
- **`ActionRow` uses the unstyled `Button` from `@ui-sdk/react/button`**, not the styled one. A row
  is not a button with its variants undone. Its note is `aria-live="polite"`, so a change in it,
  like "Up to date", is read out.
- **No outer border on phones**: `ROWS` has `divide-y border-b` only. The card look
  (`md:rounded-xl md:border`) starts at `md`.

Free to change: the icon, the colors, the paddings.

### Words on screen

- **Rules go behind the info button.** `InfoButton` (`reference/src/ui/info-button.tsx`) opens a
  sheet with one short line per rule. The lines are keys in
  `reference/src/ui/const/rules.ts`, and the screen translates them. When you are about to write
  a sentence above a list, add a line there instead.
- **Status is one line.** Home shows where things stand in one sentence
  (`reference/src/ui/home.tsx`), not a paragraph.
- **Empty states say what comes next.** Items has two: nothing saved yet ("add your first"), and
  nothing under this filter (`reference/src/ui/items.tsx`).
- **Finished states say what comes next.** After "Mark done" the item screen offers "Back to the
  list" as its primary button, with undo beside it (`reference/src/ui/item-detail.tsx`).
- Every text is a translation key (see `i18n.md`).

### Secondary actions

`ScreenActions` in `reference/src/ui/screen-actions.tsx`, with its types in
`reference/src/ui/types/screen-actions.ts`. A screen writes one array:

| Kind | On phones, in the menu sheet | From `md` up, in the toolbar |
| --- | --- | --- |
| `choice` (one of a few values, like a sort order) | Radio rows under its name; the whole row picks | A select |
| `command` (something to do) | A 56px row with an icon | A button |

- On phones the trigger is one 44px icon button with an `aria-label`. It opens a bottom sheet with
  every action as a labeled row and a "Done" big button.
- A command with `disabledNote` is disabled and shows the note in place of its label (rule 8).
- A command with `confirm` asks first. The question is rendered **inside** the sheet's content;
  that is not a detail, see `sheets-and-dialogs.md`.
- The choice between menu and toolbar is made with `useMediaQuery(DESKTOP)`, not CSS, because the
  two are different components.

The Items screen in `reference/src/ui/items.tsx` shows the whole pattern: sort, filter and "Delete
done" in one list.

### Nothing moves after an action

`reference/src/ui/item-detail.tsx` shows each technique with a comment. The worked example:
pressing "Mark done" swaps one button for two and reports success, and nothing on the screen
changes position.

1. **Two states share one grid cell.** Both are always rendered in the same cell, so the cell is
   as tall as the taller one (shortened):

   ```tsx
   <div className="grid grid-cols-[minmax(0,1fr)]">
     <div className={`[grid-area:1/1] transition-opacity ... ${done ? 'opacity-0' : ''}`} inert={done}>
       ...
     </div>
     <div className={`[grid-area:1/1] transition-opacity ... ${done ? '' : 'opacity-0'}`} inert={!done}>
       ...
     </div>
   </div>
   ```

   **Hide with `opacity-0` and `inert`, not `invisible`.** `inert` takes the hidden state out of
   the tab order and the accessibility tree and makes it unclickable. `invisible` fails in a way
   that is hard to see: the generated `Button` has `transition-all`, which animates the inherited
   `visibility` too, and the button refuses `focus()` until that transition ends.
2. **New information is laid over the screen, not inserted into it.** The "Marked done" notice is
   an absolutely positioned pill with `role="status"`. It takes no room and fades in. A line added
   above the buttons would push them out from under the thumb.
3. **The reason goes into the control.** Rule 8. No line appears under the button.
4. **What comes and goes keeps its room.** The "Clear" button beside the Items count is always in
   the layout, faded and `inert` while there is no filter to clear
   (`reference/src/ui/items.tsx`).

And **focus follows the swap.** The button that was pressed goes inert, so focus would fall back
to the page. An effect hands it to the button that took its place. It runs in an effect because
the target is inert until the change is drawn.

The same idea in smaller habits: bars have a fixed height; rows have a `min-h-*`; a scrolling list
has `[scrollbar-gutter:stable]`, so a scrollbar that appears later does not narrow the rows;
images carry `width` and `height`; numbers that change use `tabular-nums`; transitions have a
`motion-reduce:` twin.

### The full-height page

Use it when the list *is* the screen: a header row, a list that takes all the room left, and the
action bar. `reference/src/ui/items.tsx`, shortened:

```tsx
<div data-slot="full-height-page" className="flex min-h-0 flex-1 flex-col">
  <div className="... h-14 shrink-0 ...">count, clear, options</div>
  <ul
    data-scroll-restoration-id="items"
    className="... min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]"
  >
    ...
  </ul>
  <ActionBar>...</ActionBar>
</div>
```

How it works, from the outside in:

1. The shell's root is normally `min-h-dvh`: as tall as the screen at least, growing with the
   page. It also has `has-data-[slot=full-height-page]:h-dvh`. When a page with that slot is
   inside, the shell is exactly as tall as the screen (`reference/src/ui/app.tsx`).
2. `<main>` is `flex min-h-0 flex-1 flex-col` with the bottom bar's space as padding. It gets what
   the header leaves.
3. The page's root is `flex min-h-0 flex-1 flex-col`. Its fixed blocks are `shrink-0`. Its list is
   `min-h-0 flex-1 overflow-y-auto`: it gets what is left, and scrolls.

Load-bearing:

- **`data-slot="full-height-page"` on the page's root.** It is the only switch. Without it the
  shell grows and the page scrolls as usual.
- **`min-h-0` on every flex container between the shell and the list.** A flex child will not
  shrink below its content without it, and the list would make the page taller in place of
  scrolling. If the list does not scroll, an ancestor is missing `min-h-0`.
- **No written height anywhere.** The header, the bar and the safe areas can all change height;
  flexbox shares out what is there.
- **`data-scroll-restoration-id`, unique in the app.** The list scrolls, not the page, so the
  router needs the id to restore its position on the way back from a detail screen.
- **The empty state takes the list's place with the same `min-h-0 flex-1`**, so the action bar
  stays at the bottom.
- `overscroll-contain` keeps a scroll at the end of the list from moving the page behind it.

What it costs: on this screen the page does not scroll, so the iOS tap on the status bar does not
scroll the list to the top. That is the trade the owner accepted for a pinned list. Do not use the
recipe on a screen that is not mainly one list.

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `src/ui/screen-header.tsx` | As it is | The bar of a screen below a hub |
| `src/ui/sub-screen.tsx` | As it is | A sub-screen: header, info button, status and action slots |
| `src/ui/use-leave.ts` | As it is | The way out |
| `src/ui/big-button.tsx` | As it is | The big button |
| `src/components/ui/button.tsx` | Not taken: `shadcn add` writes yours | Its `xl` variant, the disabled styles (`sheets-and-dialogs.md` lists the local changes) |
| `src/ui/action-bar.tsx` | As it is | Where the big button sits |
| `src/ui/rows.tsx` | As it is | Every kind of row. Leave out the kinds you do not use |
| `src/ui/info-button.tsx` | As it is | Where explanations go |
| `src/ui/const/rules.ts` | Changed: the lines of your own screens | The lines behind each info button |
| `src/ui/screen-actions.tsx`, `src/ui/types/screen-actions.ts` | Changed: without the kinds of action your app has none of | One list of actions, two presentations |
| `src/ui/home.tsx` | As a model | A hub: status line, hub links, big button |
| `src/ui/items.tsx` | As a model | A hub that is a full-height page; kept room; empty states |
| `src/ui/item-detail.tsx` | As a model | A sub-screen; the layout-stability techniques, each with a comment |
| `src/ui/new-item.tsx` | As a model | A full-screen task; the disabled big button; the discard question |
| `src/ui/app.tsx` | As a model | The shell's side of the full-height page |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| A screen so full of text and controls that there was no room left to pick things | Tabs across the top, then filters, chips and a rules paragraph under them | Rules 2 and 13 (xcats PRs #76, #77) |
| Tabs were removed and a row of links took their place | Same thing under another name | Rule 2: one menu button on phones |
| Buying something made the card grow and everything below jump, then jump back | A status panel was inserted above the buttons | Rule 16 (xcats PR #54) |
| `focus()` did nothing right after a swap | The hidden state used `invisible`, and `transition-all` on the button animated `visibility` | Hide with `opacity-0` and `inert` |
| A bar at the bottom grew with every pick and covered the grid | It wrapped | Rule 18: one line, one height |
| The app froze in a full-screen flow and had to be killed | The only button was disabled until a render finished, and there was no cross | Rule 6 (xcats PR #85) |
| The list was too short, then too long, then cut off on another phone | Its height was a magic number (`calc(100dvh - 16rem)`), then a fixed row count | Rule 17 |
| The restored scroll position pointed at the wrong rows | A scrollbar appeared once the list was long, the list got narrower and re-flowed | `[scrollbar-gutter:stable]` on the list (xcats PR #58) |
| The main button looked different on each screen | It was styled where it was used | Rule 7: one component |
| A child that should fill a button did not, in Safari only | WebKit does not stretch the flex items of a `<button>` | Give such a child `w-full` and `self-stretch`, or build the row as in `rows.tsx`, where the button itself is the flex row |

## What to re-check because tools change

- **The button's API.** `render`, `focusableWhenDisabled` and the `data-disabled` attribute come
  from the UI SDK. Read the installed version's page:
  `node_modules/@ui-sdk/react/docs/components/button.md`.
- **The generated `button.tsx`.** `pnpm exec shadcn add button` overwrites it. The `xl` size, the
  `data-disabled:` styles and the muted compound variant are local changes. After regenerating,
  run `git diff` on the file and put them back. Check whether the new version still has
  `transition-all`; if it transitions named properties, the `invisible` problem is gone, but
  `opacity-0` with `inert` stays right.
- **`inert` as a React prop.** React 19 takes a boolean. Check the installed React still does:
  render a hidden state and confirm in the browser that the attribute is on the element and Tab
  skips it.
- **`has-data-[slot=…]:` and `[grid-area:1/1]`.** Tailwind v4 forms (verified with 4.3.5). After
  an upgrade, open a full-height page and check that the list scrolls and the page does not.
- **`scrollbar-gutter`.** It has no effect where scrollbars are overlaid, as on phones; it matters
  on desktop. Check the current browser support if a list still shifts.
- **On a real iPhone:** the action bar above the keyboard on the new-item screen, the full-height
  list ending exactly at the action bar, and the 56px button clear of the home indicator on a
  full-screen task. Nobody has checked the reference app on an iPhone. The components come from
  xcats and the page-scroll shell from lembrar. Each ran on the owner's phone; the two have not run
  together on one.
- **At 375px and 1280px, light and dark**, every time. At 320px too when a bar holds several
  things.

## Where it came from

- The rulebook (no top tabs, hubs, two kinds of screen below a hub, rows, the info button, hub
  links with live words): xcats PRs #76 and #77, written into its `AGENTS.md`.
- One menu button on phones, a toolbar on desktop, from one list: xcats PRs #77 and #87.
- The layout-stability techniques: xcats PR #54.
- The big button and the flat look: lembrar. The full-height page: lembrar, which sized it with
  one `calc()` in the shell; the reference app uses flexbox with no `calc()`.
- `ScreenHeader` and `useLeave`: xcats. There the header sat in a grid row; here it is `sticky`,
  because the page scrolls.
- The rule about an exit that always works: xcats PR #85.

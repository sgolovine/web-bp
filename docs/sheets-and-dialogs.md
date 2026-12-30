# Sheets and dialogs

## What it is and when you need it

This guide covers everything that opens over a screen: bottom sheets, the drawer from the side,
dialogs, confirmations and toasts.

Read this when you add a sheet or a confirmation, decide between a toast and a sheet, choose a
drawer library, or see one of these: a drawer that opens behind a dialog, a sheet that cannot be
pressed, a press outside a confirmation that does nothing, a dialog that opens in the wrong place
on an iPhone.

The short version: one responsive sheet for content, one confirmation for questions, both a bottom
sheet on phones and a centered dialog from `md` up. Drawers are vaul, behind a wrapper. Everything
else is the UI SDK.

## The rules

1. **One sheet.** Anything that opens over a screen to be read or chosen from is a
   `ResponsiveSheet`: a drawer that rises from the bottom on phones, a centered dialog from `md`
   (48rem) up. A sheet on phones and a modal on desktop was asked for, or reused, four times in
   xcats. It is the default, not a per-feature decision.
2. **Drawers and bottom sheets use vaul, through the wrapper in `components/ui/drawer.tsx`.** The
   owner asked for vaul by name four times. Use the wrapper for every drawer; never import `vaul`
   anywhere else.
3. **Everything else that pops up is a UI SDK component**: dialog, alert dialog, toast, select,
   menu. Never hand-roll one. A `div` with `role="dialog"` is a bug here.
4. **What a drawer opens renders inside that drawer's content, and a drawer opened from a dialog
   renders inside that dialog's content.** Mounted apart they stack in the right order and do not
   work: one of the two cannot be pressed. This rule exists because the app has two overlay
   systems; see below.
5. **Nothing else portals into `<body>` and relies on `z-index` to be on top.** UI SDK popups live
   in the browser's top layer, and no `z-index` reaches above it.
6. **Never render a dialog, drawer or toast inside an element that has `backdrop-filter`,
   `transform`, `perspective` or `filter`.** iOS Safari positions a top-layer popup against that
   ancestor instead of the screen. Keep the trigger inside such an element if you must, and the
   popup's content outside it.
7. **An action that cannot be undone asks first, in a `Confirm`.** Never `window.confirm()` or
   `alert()`: they cannot be styled, they block the page, and an installed iOS app shows them with
   the site's address.
8. **A confirmation is a bottom sheet with big buttons on phones and a centered dialog from `md`
   up.** It stays an alert dialog in both: same role, same focus trap. In lembrar an agent built a
   centered popup, and the owner had it replaced with the app's bottom sheet four days later. On a
   phone there is one kind of overlay, and it comes from the bottom, where the thumb is.
9. **The safe answer comes first, gets the focus, and is what pressing outside means.** The
   answers are named for what they do: "Keep it" and "Delete", not "Cancel" and "OK".
10. **Every confirmation can be turned off, one switch each, and a new one starts on.** A user who
    deletes items all day should not be asked every time.
11. **No question when there is nothing to lose.** The cross on an empty form just leaves.
12. **Focus moves into a sheet when it opens, onto the sheet itself.** Not onto its first button:
    the user reads before choosing. And not left on the page: a keyboard or screen reader user
    would still be under the sheet.
13. **A sheet has a visible way to close.** A "Done" button at the bottom. Dragging down and
    pressing outside work too, but neither is plain to see.
14. **A toast is for news that has no place on the screen.** It does not confirm a tap (the screen
    shows that itself; see "Nothing moves" in `screens.md`), and it never carries a decision. The
    update prompt in xcats started as a toast and was replaced by a sheet.
15. **After any change to a dialog or the drawer, open both orders of the Layers bench** (Dialog
    first, Drawer first) on the dev tools page. Stacking breaks without any error.

## How it works

### Two overlay systems

The UI SDK's dialogs, alert dialogs and popups are shown in the browser's **top layer**. The top
layer is above the whole page, whatever the `z-index`, and its members stack in the order they
were opened.

vaul is built on Radix's dialog. It portals its drawer into the page and relies on `z-index`.

Put the two in one app and a drawer opened from a dialog appears **under** it. That happened in
xcats the day vaul went in.

### The wrapper

`reference/src/components/ui/drawer.tsx`. Its header comment is the short form of this section.

1. Each `Drawer` renders an empty `<div popover="manual">` beside itself. `manual` means the
   browser never opens or closes it on its own, and opening it does not close other popovers.
2. The `div` has no box of its own:
   `inset-auto m-0 size-0 overflow-visible border-0 bg-transparent p-0`. The drawer inside keeps
   its own `position: fixed` and lays out against the screen as before.
3. vaul is told to portal into it: `container={layer}`.
4. An effect shows the `div` in the top layer (`showPopover()`) while the drawer is open **or the
   `div` still has children**, and hides it when it is empty. A `MutationObserver` on `childList`
   tells it when the children change.
5. The top layer does the rest. The drawer is above whatever was open before it, and a UI SDK popup
   opened from inside it is above it in turn.

Load-bearing:

| Detail | Why |
| --- | --- |
| Shown while it has children, not while `open` | vaul's `onAnimationEnd` does not fire when the parent closes the drawer by changing `open`. Hiding at once cuts the slide-out. Radix unmounts the drawer when the slide-out ends, which empties the wrapper. |
| `popover="manual"` | `auto` would close other popovers and be closed by an outside press. |
| The box-stripping classes | A popover has default margins, a border and a centered position. |
| `useLayoutEffect` | So the wrapper is in the top layer before the browser paints the drawer. |
| The wrapper tracks `open` itself, controlled or not | It has to know, and vaul does not tell it. |
| `autoFocus = true` by default | vaul leaves focus on the trigger by default, so that an input in the drawer does not raise the iOS keyboard. Without focus in the drawer, a keyboard user is still on the page under it. |
| The grab handle is drawn in `DrawerContent`, for bottom drawers only | So no caller forgets it. |

**The wrapper sets the oldest browser the app works in.** It needs the Popover API, which Safari
has from 17, Chrome from 114 and Firefox from 125, and it has no fallback: in an older browser the
effect throws and no drawer opens, which on a phone is every sheet and every confirmation. That
is read from the compatibility tables; no old browser was run. Safari 17 as the floor is the
owner's to accept ([maintaining.md](maintaining.md) lists it). The themes agree with it: their
fallback for `light-dark()` covers Safari before 17.5 (`styling-and-themes.md`).
| `max-h-[calc(100dvh-6rem)]` on a bottom drawer | In `dvh`, so the sheet does not hide under the browser's bars; 6rem short of the top, so the page behind stays visible. |

Free to change: the overlay's tint, the radius, the handle's look, the side drawer's width
(`w-3/4`, `sm:max-w-xs`).

**Why not `bindPersistentLayer`.** The UI SDK documents a way to lift another package's overlay
into the top layer: a `popover="manual"` element bound with `bindPersistentLayer` from
`@ui-sdk/core`. It was tried here first. It is meant for things that stay usable under everything,
like a toaster or a chat widget: a press inside a persistent layer never dismisses anything. A
confirmation opened from a drawer sits inside the drawer's DOM, so pressing outside the
confirmation no longer gave the safe answer. Do not switch to it for drawers.

### Reduced motion in the drawer

vaul 1.1.2 has no answer for `prefers-reduced-motion`: its drawers slide for half a second whatever
the user's setting. The reference app replaces the slide with a 150 ms fade, in plain CSS at the
end of `reference/src/css/index.css`:

```css
@media (prefers-reduced-motion: reduce) {
  [data-slot="drawer-content"][data-vaul-drawer][data-vaul-snap-points="false"][data-vaul-drawer-direction][data-state="open"] {
    animation-name: drawer-fade-in;
    animation-duration: 150ms;
  }
  [data-slot="drawer-content"][data-vaul-drawer][data-vaul-snap-points="false"][data-vaul-drawer-direction][data-state="closed"] {
    animation-name: drawer-fade-out;
    animation-duration: 150ms;
  }
  [data-slot="drawer-overlay"][data-vaul-overlay][data-vaul-snap-points="false"] {
    animation-duration: 150ms;
  }
}
```

with `drawer-fade-in` and `drawer-fade-out` as two `@keyframes` on `opacity` below it.

Load-bearing:

| Detail | Why |
| --- | --- |
| Plain CSS outside any `@layer`, not classes on `DrawerContent` | vaul injects its own `<style>` element, outside any cascade layer. Every Tailwind class is in a layer, and unlayered CSS beats layered CSS whatever the selectors. A `motion-reduce:` class on the drawer does nothing. |
| Five attribute selectors on the panel, three on the overlay | vaul's own rules have four and two, and its `<style>` comes after the app's stylesheet, so a rule of equal weight loses. One attribute more wins without `!important`. `data-slot` is the wrapper's own attribute. |
| The fade is an animation with keyframes that exist | Radix, under vaul, unmounts a closed drawer when its animation ends. An `animation-name` with no keyframes never ends: the closed drawer stays mounted, the wrapper stays in the top layer, and the page under it cannot be pressed. `animation-name: none` is safe too (Radix then unmounts at once), but nothing fades. |
| The overlay's duration is shortened as well | It fades already. Left at half a second it would dim the page long after the panel had gone. |

What it leaves: a sheet still follows the finger while it is dragged, and settles back when it is
let go short of closing. vaul sets that transition inline, where only `!important` could reach
it, and it is the user's own movement. A drawer with snap points moves by the same inline
transitions and is not covered; the reference app has none.

Checked in Chromium with reduced motion emulated, for a bottom drawer and the drawer from the
left: closing with the button, with Escape, by pressing outside, by a drag, and by a link that
changes `open`, the drawer is unmounted and the wrapper hidden after about 200 ms. Without the
setting it takes about 550 ms, as before. Not checked on an iPhone.

### The render-inside rule

The wrapper fixes the order. It cannot fix this:

| How they are mounted | What happens |
| --- | --- |
| A drawer mounted outside an open modal dialog | The dialog makes everything outside itself inert. The drawer shows and cannot be used. |
| A dialog mounted outside an open drawer | Radix turns pointer events off for everything outside the drawer (`pointer-events` on `body`). The dialog shows and cannot be pressed. |
| Each rendered inside the content of the one that opened it | Both work, in either order, three levels deep. |

So the rule is about where the JSX sits, not where the trigger is:

```tsx
<DrawerContent>
  ...
  <Confirm open={asking} onOpenChange={setAsking}>
    <ConfirmSheet ... />
  </Confirm>
</DrawerContent>
```

The reference app's example is the "Delete done" command in the Items menu: `ScreenActions`
renders the command's confirmation inside the drawer's content
(`reference/src/ui/screen-actions.tsx`). The Layers bench shows both orders:
`reference/src/ui/dev-layers.tsx`.

What follows for anything that opens on its own, like the update prompt: it is mounted apart from
whatever is open, so it must wait until nothing is open over the page (see `updates.md`).

**Escape.** Radix takes the key first. In a drawer, Escape closes the drawer, even when focus is
in a confirmation opened from it. In the order drawer, dialog, drawer, the first Escape closes the
top drawer and the second closes the first drawer and its dialog together. This is known and
accepted. One more thing is known and left as it is: at 1280px, in "Dialog first", an Escape
pressed within about a second of the drawer opening can do nothing, and the next one closes it. A
port of the bench in a trial app showed it in 3 runs of 5 with 0.8 s between the two, and in none
with 2.5 s, nor at 375px. So it is a key that lands while the drawer is still settling over a
centered dialog. If a scripted walk fails there, wait for the drawer before pressing.

### The responsive sheet

`reference/src/ui/responsive-sheet.tsx`. Props: `open`, `onOpenChange`, `title`, `description`,
`children`. It is controlled: the caller owns the state and renders its own trigger.

| | Phones | From `md` up |
| --- | --- | --- |
| Component | The vaul wrapper | The UI SDK dialog |
| Focus on open | The sheet itself: `onOpenAutoFocus={focusContent}` | The dialog itself: `initialFocus="content"` |
| Height | `max-h-[calc(100dvh-6rem)]`, from `DrawerContent` | `max-h-[calc(100dvh-4rem)]` |
| Body | `min-h-0 flex-1 overflow-y-auto` | `min-h-0 overflow-y-auto` |
| Close | "Done" big button in the footer, a drag, a press outside, Escape | The dialog's close button, a press outside, Escape |
| Bottom padding | `pb-[max(1rem,env(safe-area-inset-bottom))]` on the footer | none needed |

Load-bearing:

- **`title` and `description` are required props.** Both components need them for screen readers,
  and `ResponsiveSheet` shows the description under the title. In a drawer or a dialog you put
  together yourself, where a description would only repeat the title on screen, hide it with
  `sr-only`, as the drawer of sections does (`reference/src/ui/section-nav.tsx`); do not leave it
  out.
- **The title stays put and the body scrolls.** The header is `shrink-0`, the body has `min-h-0`
  and the overflow. A sheet with long content must not push its own "Done" button off the screen.
- **`useMediaQuery(DESKTOP)` picks the component**, because a drawer and a dialog are different
  components. It only works below `ClientOnly` (see `app-shell.md`).
- **`focusContent`** (`reference/src/ui/util/focus-content.ts`) prevents the default and focuses
  the drawer's content element. Use it on every bottom sheet that is read before it is used.

The info button is its smallest user (`reference/src/ui/info-button.tsx`).

### A drawer of your own

When the responsive sheet does not fit (a drawer from the left, a menu of rows), build from the
wrapper's parts: `Drawer`, `DrawerTrigger asChild`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`,
`DrawerDescription`, `DrawerFooter`, `DrawerClose asChild`. `direction="left"` and the others are
vaul's. Two examples: `SectionMenu` in `reference/src/ui/section-nav.tsx` and `ActionsMenu` in
`reference/src/ui/screen-actions.tsx`.

- Always give it a `DrawerTitle` and a `DrawerDescription` (`sr-only` is fine).
- Put **`data-vaul-no-drag`** on anything inside that takes its own drags: a slider, a carousel, a
  map. Without it vaul drags the sheet.
- React events bubble through the React tree, not the DOM. A click inside a drawer reaches the
  `onClick` of the element that rendered the drawer, although on screen the two are far apart. A
  header that reacts to taps on itself must ignore the ones that come from its own drawer.
- A drawer with a text field: keep `onOpenAutoFocus={focusContent}`, so the sheet takes the focus
  and the keyboard does not come up by itself. Or pass `autoFocus={false}` to get vaul's own
  behavior back.
- Pad the bottom with `pb-[max(1rem,env(safe-area-inset-bottom))]`.

### Confirmations

Three parts, in `reference/src/ui/confirm.tsx` and `reference/src/ui/confirm-trigger.tsx`:

- **`Confirm`** holds the state and the alert dialog. It can be controlled (`open`,
  `onOpenChange`) or not.
- **`ConfirmSheet`** is what it shows: `title` (the question), `description` (what happens, one
  sentence), `keepLabel` (the safe answer), `actLabel`, `destructive`, `onAct`.
- **`ConfirmTrigger`** is the button. It takes a `ConfirmId` and `onAct`. With that confirmation
  turned on it opens the question; turned off, it calls `onAct` at once.

Three ways to ask, each with an example:

| Who asks | How | Reference |
| --- | --- | --- |
| A button | `Confirm` around a `ConfirmTrigger` and a `ConfirmSheet` | Delete in `src/ui/item-detail.tsx` |
| Something that is not a button: a switch, the cross of a task | Controlled `Confirm` with no trigger; read `useAsksFirst(id)` and open it or act | `src/ui/new-item.tsx`, `src/ui/dev-tools-switch.tsx` |
| An entry in a screen's action list | `confirm` on the command | `src/ui/items.tsx` |

With a trigger, `onAct` is written twice: on the `ConfirmTrigger` (for when the question is off)
and on the `ConfirmSheet` (for when it is on). Both must do the same thing.

How it is a sheet on phones and still one alert dialog: the placement is in the generated
component, as a local change (`reference/src/components/ui/alert-dialog.tsx`):

```
max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:max-w-none max-md:rounded-t-xl max-md:border-t
max-md:pb-[max(1rem,env(safe-area-inset-bottom))]
motion-safe:max-md:data-open:slide-in-from-bottom motion-safe:max-md:data-closed:slide-out-to-bottom
motion-reduce:data-open:fade-in-0 motion-reduce:data-closed:fade-out-0
```

with the `md:` classes of the centered dialog beside them (its zoom is `motion-safe:` too). Only
the placement differs. The footer puts the two answers side by side at equal width on phones
(`flex gap-2 *:min-w-0 *:flex-1 md:justify-end md:*:flex-none`), and `ConfirmSheet` renders each
answer as a `BigButton` on phones and a normal `Button` from `md` up, through the `render` prop.

Load-bearing:

- **The safe answer is first in the footer.** The alert dialog focuses the first close part, so
  Enter on a freshly opened question keeps things as they are.
- **Pressing outside gives the safe answer.** A UI SDK alert dialog stays open on an outside press
  by design. `Confirm` listens to `onDismissAttempt` and closes when
  `details.reason === 'outside-press'`. Escape already closes it.
- **It is not a drawer.** A confirmation built on the vaul drawer would lose the alert dialog role
  and could be dragged away. Keep the alert dialog and place it with classes.
- **`motion-safe:` on the slide and on the desktop zoom, `motion-reduce:` on the fade.** See
  `mobile-and-ios.md`.

Free to change: the words, the radius, whether the acting answer is styled `destructive`.

### The switch for each confirmation

A confirmation is identified by a `ConfirmId`. Adding one starts in one place, and the type
checker then points at each of the others:

1. `CONFIRM_IDS` in `reference/src/store/const/settings.ts`: the list, in the order of the
   switches. Add the new id here. The type `ConfirmId`
   (`reference/src/store/types/settings.ts`) is made from this list,
   `(typeof CONFIRM_IDS)[number]`, so there is no second list to forget.
2. `DEFAULT_SETTINGS.confirm` in the same file: `true`. A missing id is a type error.
3. `CONFIRM_WORDS` in `reference/src/ui/const/confirm.ts`: the keys of the switch's name and note.
   It is checked with `satisfies Record<ConfirmId, …>`, so a missing id is a type error.
4. The texts in the English locale file (see `i18n.md`). The two keys are typed, so a key that
   is not in the file is a type error too.

Load-bearing: the type comes from the list, not the list from the type. With the union written
out and the list typed `readonly ConfirmId[]`, as it was here at first, an id added to the union
and left out of the list compiled, got no switch, and asked first for good.

The Confirmations screen (`reference/src/ui/confirmations.tsx`) maps `CONFIRM_IDS` to switch rows
and needs no change. The settings loader treats a confirmation as off only when the save says
`false`, so an existing user gets a new one turned on (see `state-and-storage.md`).

`useAsksFirst(id)` (`reference/src/ui/use-asks-first.ts`) reads the switch. Outside the app shell,
where there are no settings, it answers `true`: when in doubt, ask.

### Toasts

`reference/src/components/ui/toast.tsx` is the shadcn component on the UI SDK's toast region. One
`<Toaster>` is mounted in the root route, inside the language gate (its close label is
translated):

```tsx
<Toaster className="bottom-[calc(var(--bottom-nav-space)+0.75rem)] md:bottom-4" />
```

Load-bearing: the position uses `--bottom-nav-space`, the same variable the content is padded by
(see `navigation.md`), so a toast sits above the bottom bar, and from `md` up, where there is no
bar, at the edge. On a full-screen task it does not drop: the shell sets the variable to `0px` on
its own element, and the toaster is mounted in the root route, outside it. xcats repeated the
bar's height by hand in this class; that is the thing not to do.

A toast knows about the bottom bar and not about an `ActionBar`. On a screen with a big button it
sits where that button is, and one that stays until it is closed, like the failed-save toast,
covers the screen's main action until then. A trial port met this. The default is to leave it:
do not move the toaster or teach it about the action bar before someone has looked at it on a
phone. The owner has not confirmed this; it is on their list in
[maintaining.md](maintaining.md).

Calling one: `toast('…')`, `toast.success('…')`, `toast.error(title, { id, description, action })`,
`toast.dismiss(id)`. The reference app has four uses, and they show what a toast is for:

- A language that failed to load, with a Retry action
  (`reference/src/ui/use-language-switch.ts`). The failure has no place on the screen the user is
  on.
- A change that did not reach storage (`reference/src/ui/use-save-failed.ts`). It can happen on any
  screen, it is said once, and it stays until closed (`duration: Number.POSITIVE_INFINITY`). See
  `state-and-storage.md`.
- "Starter was updated to 0.2.0", after an update that went in without a prompt, and only
  when that version has no user notes or they could not be loaded
  (`reference/src/ui/whats-new.tsx`). With notes, the update sheet shows them. See `updates.md`.
- A result on the dev tools page.

What a toast is not for: confirming an action the screen already shows, anything the user must
answer, anything they need to read at their own pace. Those are a status in place, a confirmation
and a sheet.

### Local changes to generated components

The components in `src/components/ui/` are not taken from the reference: `pnpm exec shadcn add
<name>` writes each with today's shadcn, and the reference's file shows what was changed in it by
hand. Only `drawer.tsx` is not generated (it is the vaul wrapper, above).

The method, for one component:

```sh
printf 'n\n' | pnpm exec shadcn add <name> -y   # "no" to overwriting a component you have
pnpm format
diff src/components/ui/<name>.tsx <web-bp>/reference/src/components/ui/<name>.tsx
```

The diff is the list of local changes. Apply each one whose reason below still holds, and leave
the rest of the file as today's shadcn wrote it. With the versions of 30 December 2026 (shadcn
4.24.1, UI SDK 0.1.0-beta.26) the twelve components were generated again in a fresh scaffold, and
this is every difference:

| Component | Local change | Why |
| --- | --- | --- |
| `accordion` | `motion-safe:` before the panel's two `animate-accordion-*` classes | Reduce Motion: the panel opens and closes at once |
| `alert-dialog` | The content is a sheet at the bottom on phones (the `max-md:` classes, with the bottom safe area) and the centered dialog from `md`; the slide and the zoom are `motion-safe:` | The answers are where the thumb is; Reduce Motion |
| `alert-dialog` | `AlertDialogAction` and `AlertDialogCancel` take `render`, with a `Button` as the default, and the action closes with `value="confirm"` | `Confirm` passes its own buttons through `render` and reads that value |
| `alert-dialog` | No `size` prop and no `AlertDialogMedia`; the header, footer and title have plain classes | Nothing uses them: one look for every confirmation |
| `badge` | `[&>svg]:size-3!` became `[&>svg]:size-3` | No `!important`, also not in a generated component (`styling-and-themes.md`) |
| `button` | The sizes `xl` (56px) and `icon-xl` (44px) | The big button and an icon button on a phone |
| `button` | `disabled:opacity-50` became `data-disabled:opacity-50`, and a compound variant shows the disabled big primary button muted | A button that stays focusable while disabled has `aria-disabled` and no `disabled` attribute (`screens.md`) |
| `dialog` | `motion-safe:` on the zoom | Reduce Motion: the dialog only fades |
| `dialog` | "Close", twice, became `t('common.close')` | Lint: no text typed into a component |
| `dialog` | `after:absolute after:-inset-2 after:content-['']` on the close button | A 44px target for a button drawn at 28px |
| `input`, `textarea` | A comment on `text-base` | None in the code: 16px on phones is the generator's |
| `label` | A `biome-ignore` line for `lint/a11y/noLabelWithoutControl` | Lint: the caller names the control with `htmlFor` |
| `radio-group` | None | |
| `select` | `motion-safe:` on the popup's slide and zoom | Reduce Motion: the popup only fades |
| `switch` | `motion-reduce:transition-none` on the thumb | Reduce Motion: the thumb does not slide |
| `toast` | `motion-reduce:transition-none` on the toast, `motion-safe:animate-spin` on the spinner | Reduce Motion |
| `toast` | `aria-label="Close toast"` became `t('common.closeToast')` | Lint: no text typed into a component |
| `toast` | `ToastIcon`'s `let` and five reassignments became `toastIconFor`, a function that returns | Lint: the `no-let` and `no-reassignment` rules |
| `toast` | `relative` and `after:absolute after:inset-x-0 after:-inset-y-2 after:content-['']` on the action | A target 44px tall for a button drawn at 28px |

The first line `'use client'` is on some of today's files and not on the reference's, and the
other way round. It does nothing in an app without server components: leave it as generated.
`pnpm format` writes `import type` in `button.tsx` by itself. The two texts need the keys
`common.close` and `common.closeToast` in the English file.

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `src/components/ui/drawer.tsx` | As it is | The vaul wrapper; its comment is the rule in short |
| `src/css/index.css` | As it is | Its last block: the drawers with Reduce Motion on. It comes with the wrapper |
| `src/ui/responsive-sheet.tsx` | As it is | The one sheet |
| `src/ui/util/focus-content.ts` | As it is | Focus on the sheet itself |
| `src/ui/confirm.tsx`, `src/ui/confirm-trigger.tsx` | As it is | The confirmation and its button |
| `src/ui/use-asks-first.ts` | As it is | Reading a switch |
| `src/ui/const/confirm.ts` | Changed: your confirmations | The words of each switch |
| `src/store/types/settings.ts`, `src/store/const/settings.ts` | Changed: the fields and the confirmations your app has | `ConfirmId`, `CONFIRM_IDS`, the defaults |
| `src/ui/confirmations.tsx` | As it is | The screen of switches |
| `src/ui/info-button.tsx` | As it is | A responsive sheet in use |
| `src/ui/screen-actions.tsx` | Changed: without the kinds of action your app has none of | A drawer of rows, with a confirmation rendered inside it |
| `src/ui/section-nav.tsx` | Changed: without the counts, when no section counts anything | A drawer from the left |
| `src/ui/dev-layers.tsx` | As it is | The Layers bench: both stacking orders |
| `src/components/ui/accordion.tsx`, `src/components/ui/alert-dialog.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/button.tsx`, `src/components/ui/dialog.tsx`, `src/components/ui/input.tsx`, `src/components/ui/label.tsx`, `src/components/ui/radio-group.tsx`, `src/components/ui/select.tsx`, `src/components/ui/switch.tsx`, `src/components/ui/textarea.tsx`, `src/components/ui/toast.tsx` | Not taken: `shadcn add` writes yours | The generated components, each with the local changes listed under "Local changes to generated components" |
| `src/routes/__root.tsx` | Not taken: the scaffold wrote yours | Where the toaster is mounted |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| A bottom sheet opened from a dialog appeared behind it | Two overlay systems: top layer and `z-index` | The wrapper (xcats PR #59) |
| The sheet vanished without its slide-out | The wrapper was hidden when `open` turned false | Shown while it has children |
| With Reduce Motion on, every sheet still slid in and out | vaul has no reduced-motion handling, and no class can override its stylesheet | The plain CSS block in `src/css/index.css` |
| After opening a sheet, Tab moved through the page under it | vaul leaves focus on the trigger | `autoFocus` on in the wrapper |
| Pressing outside a confirmation opened from a drawer did nothing | The drawer was a persistent layer | The observer wrapper, not `bindPersistentLayer` |
| A drawer over a dialog showed and could not be used; or the other way around | They were mounted apart | Rule 4 |
| A dialog opened too high on iPhone, partly under the status bar, its backdrop cut off | It was rendered inside a bar with `backdrop-filter` | Rule 6 (xcats PR #27) |
| The browser's own "confirm" box in an installed app | `window.confirm()` | Rule 7 |
| A centered popup for a question on a phone, redone as a bottom sheet four days later | An agent chose a centered dialog where the app already had a bottom sheet | Rule 8 |
| "A new version is available" as a toast with a button | A decision in a toast | Rule 14 (xcats PR #80) |
| A toast could cover the bottom bar (noted in lembrar and left open there) | Its position did not know about the bar | `--bottom-nav-space` in the toaster's class |

Where the two apps differed: in xcats every confirmation and every info sheet was a centered
dialog at all sizes. The reference app follows the owner's later choice in lembrar: on phones both
rise from the bottom.

## What to re-check because tools change

**vaul is not maintained.** Version 1.1.2 is from December 2024 and is still the latest. The
repository's README on GitHub says so; the copy of the README inside the npm package does not.
Check both facts:

```sh
npm view vaul version time.modified
gh api repos/emilkowalski/vaul/contents/README.md -H "Accept: application/vnd.github.raw" | head -5
```

**Before choosing vaul again, compare it with the UI SDK's own drawer on a real iPhone.** This
comparison has never been made. xcats moved to vaul while on UI SDK 0.1.0-beta.24. Since then
(beta.25 and beta.26) the UI SDK drawer gained or fixed swipe to dismiss, snap points, nested
drawers, sides and its feel on iPhone, and it lives in the top layer like the dialogs, so it needs
no wrapper and no render-inside rule. Read its page for the installed version:

```sh
less node_modules/@ui-sdk/react/docs/components/drawer.md
pnpm exec shadcn docs drawer -b ui-sdk
```

Build the same bottom sheet with both, install the app on an iPhone, and compare: the drag and the
release, scrolling a long list inside the sheet, a text field with the keyboard open, a sheet
opened from a dialog, and reduced motion. The owner likes how vaul's sheets feel under the finger
and asked for it by name, so the decision is theirs: show them both. If the UI SDK drawer wins, the
wrapper goes away and `data-vaul-no-drag` becomes that drawer's own attribute.

Other things to check:

- **`shadcn add` overwrites local changes.** `pnpm exec shadcn add drawer` for the UI SDK base
  installs a drawer built on the UI SDK, not on vaul: it would replace the wrapper. `add
  alert-dialog` would drop the bottom-sheet placement, and `add dialog` the `motion-safe:` on its
  zoom. Look at `git diff` after any `add`. "Local changes to generated components", above, has
  the whole list and the way to make it again; when shadcn or the UI SDK has moved, make it again
  before you trust the table.
- **vaul's own stylesheet, after an upgrade.** The reduced-motion block counts on vaul's selectors
  (four attributes on the panel, two on the overlay) and on its attribute names. Read the CSS at
  the top of `node_modules/vaul/dist/index.mjs`, then close a drawer with reduced motion emulated
  (in Chromium's dev tools: Rendering, "Emulate CSS media feature prefers-reduced-motion") and
  check that `[data-slot="drawer-content"]` leaves the DOM.
- **The alert dialog's dismissal API.** `onDismissAttempt` and the reason `'outside-press'` are
  from UI SDK 0.1.0-beta.26, which is still a beta. Read
  `node_modules/@ui-sdk/react/docs/components/alert-dialog.md`, and after an upgrade press outside
  a confirmation.
- **`initialFocus="content"`** on the dialog: `node_modules/@ui-sdk/react/docs/components/dialog.md`.
- **How the UI SDK treats other packages' overlays:** "Overlays From Other Packages" in
  `node_modules/@ui-sdk/react/docs/popups.md`. If that section changes, the reason
  `bindPersistentLayer` failed may be gone.
- **The Layers bench, after every upgrade of vaul, the UI SDK or React.** Turn the dev tools on
  under Menu, Info; open Dev tools; press "Dialog first" and "Drawer first". Each opens three
  layers. Each must come up above the last, take presses, and close alone on its own answer.
- **On a real iPhone:** the drag to dismiss, the bottom padding of a sheet over the home
  indicator, and a confirmation opened from a sheet. Nobody has checked the reference app on an
  iPhone. The wrapper is xcats' code, which ran on the owner's phone. The bottom-sheet placement of
  the alert dialog is new here and has only been seen in desktop Chromium at 375px.

## Where it came from

- vaul and the top-layer wrapper: xcats PR #59. The `bindPersistentLayer` trial and the
  render-inside rule: the reference app.
- Sheet on phones, dialog on desktop, for the sheets that hold content (a card, a shop, a
  picker): xcats, from its first day. Its confirmations and info sheets were not among them.
- Confirmations as a bottom sheet with big buttons: lembrar. Confirmations with a switch each
  (`ConfirmId`, `useAsksFirst`, `ConfirmTrigger`): xcats.
- No native `confirm()`: lembrar.
- The update prompt as a sheet in place of a toast: xcats PR #80.
- The `backdrop-filter` rule: xcats PR #27.

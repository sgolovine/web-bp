# The Menu: settings, Info and dev tools

## What it is and when you need it

The last section of every app is the Menu. It is called "Menu" in the bottom bar on phones and
"Settings" with a gear from `md` up. It is a hub: one row for each screen that belongs to no other
section. In the reference app those are Appearance, Confirmations, Language, Info and, once turned
on, Dev tools. The Language row shows only when a build offers two languages or more. An app with
one theme has no Theme group either, and its Appearance row says the mode alone: a choice of one is
no choice. That second rule is the default for an app with one theme: the reference has two themes
and never meets it, and the owner has not confirmed it ([maintaining.md](maintaining.md), "Waiting
for the owner"). The reference's second language is a draft, so its production build has no
Language row: look at it in `pnpm dev`, or build with `VITE_DRAFT_LANGUAGES=1`.

Read this when you start a new app (the Menu comes with the shell), when you add a setting or a
row to the Menu, when an action starts to ask before it happens (it needs a switch), when the
owner wants to try something on their phone that needs a tool, and when you add anything meant
for developers.

Other guides own parts of what shows here, and this one points to them: the row components and
the rules for hubs are in `screens.md`, the themes behind Appearance in `styling-and-themes.md`,
confirmations in `sheets-and-dialogs.md`, the Language screen in `i18n.md`, the update sheet and
"Check for updates" in `updates.md`, and how a setting is saved in `state-and-storage.md`.

Paths in this guide are under `reference/`, the model app. Take its files one pattern at a time,
the way the table under [Reference files](#reference-files) marks each. Never take its
`package.json` or lockfile: a copy carries old versions into your app (see `start-a-new-app.md`).

## The rules

1. **The Menu is a hub of rows, and each settings screen is a route of its own.** Not one long
   settings page, not tabs, not a dialog. A place in the app is a route: it has an address, Back
   works, and a link can open it. The owner asked for this shape in both apps, and each app built
   it from nothing.
2. **Each row says where its setting stands,** in a few live words: "System · Neutral", "All on",
   "Version 0.6.0". Most visits to the Menu then end there, without opening anything.
3. **A row is there only when something is behind it, and the route checks for itself too.** The
   Language row needs more than one language. The Dev tools row needs the dev tools turned on. A
   URL can be typed, so each of those routes redirects when its condition is false.
4. **A setting applies and saves at once. There is no Save button.** The result is on screen, so
   there is nothing to confirm.
5. **Pick the row by the kind of setting:** a switch row for on or off, radio rows for one of a
   few, an action row for something that happens at a tap, a hub link to go somewhere. The whole
   row is the target, always.
6. **Every action that asks first has a switch on the Confirmations screen, and starts on.** The
   owner asked for each confirmation to be something a user can turn off.
7. **Info holds the version with its notes, "Check for updates", and the dev tools switch.** The
   owner listed these contents. The version is also the Info row's status in the Menu, so it is
   visible without opening anything.
8. **Dev tools are in every build and on in none. A setting turns them on, never the
   environment.** They have to work in the installed app on the owner's phone, and an iPhone has
   no inspector without a Mac. A tool that exists only in a dev build does not exist where the
   hard bugs are.
9. **Turning the dev tools on asks first,** because they change the user's own data with no undo.
10. **The dev tools route guards itself and loads its code only when it opens.** The tools add
    nothing to the app's start for the users who never turn them on.
11. **Nothing for developers appears among a user's choices.** No test language in the language
    list, no debug theme in the theme list. A dev-only option goes on the dev tools page. The
    owner had one removed that only ever showed in dev builds.
12. **The dev tools page stays in English,** like scripts and errors for developers. Only the
    owner reads it.
13. **A settings screen that moves leaves a redirect behind.** A bookmark or an installed app's
    shortcut may still hold the old address.

## How it works

### The hub

`src/ui/menu.tsx` is a list of `HubLink` rows inside `HubLinks`:

| Row | Route | Status words | Shown |
| --- | --- | --- | --- |
| Appearance | `/menu/appearance` | The mode and the theme: "System · Neutral" (`useAppearanceWords`) | Always |
| Confirmations | `/menu/confirmations` | "All on", "All off", or how many are on (`confirmStatus`) | Always |
| Language | `/menu/language` | The language on screen, under its own name, and whether it follows the system (`languageStatus`) | With more than one language |
| Info | `/menu/info` | "Version 0.6.0" | Always |
| Dev tools | `/menu/dev` | What they hold: "Sample items, layers and the update sheet" | With the dev tools on |

Load-bearing:

- **`HubLink` requires `status`.** The type will not let a row ship without its live words (rule
  2).
- **The status helpers take `t` and the settings and return a string**
  (`src/ui/util/settings.ts`). They are plain functions with a test
  (`src/ui/__tests__/settings.test.ts`), not text built inside the component.
- **The condition for a row and the guard of its route are the same test.**
  `AVAILABLE_LANGUAGES.length > 1` shows the Language row, and `menu_.language.tsx` redirects to
  `/menu` with fewer than two. `settings.devTools` shows the Dev tools row, and `requireDevTools`
  guards the route.

The name of the section ("Menu" or "Settings") and its icon come from the sections table; see
`navigation.md`.

### The routes

Each screen is `src/routes/_app/menu_.<screen>.tsx`: a sub-screen below the Menu, with a back
arrow, and the bottom bar stays. The route file is thin. It names the title, the section to go
back to, and the lines behind the info button, and renders one component from `src/ui/`:

```tsx
<SubScreen
  title={t('menu.info.title')}
  section="/menu"
  rulesTitle={t('menu.info.rules.title')}
  rules={INFO_RULES.map((rule) => t(rule))}
>
  <Info />
</SubScreen>
```

How a settings screen explains itself is the same as everywhere: no paragraph above the rows, and
"how it works" behind the info button (`src/ui/const/rules.ts`; see `screens.md`).

`src/routes/_app/menu_.theme.tsx` is rule 13 in practice. Appearance was at `/menu/theme` once, so
that file only redirects, with `replace: true`, and `src/ui/__tests__/moved-screens.test.ts` holds
it.

### The rows

The row components are in `src/ui/rows.tsx`. The radio rows and the cards are written where they
are used (`src/ui/appearance.tsx`, `src/ui/language-list.tsx`), around the `RadioGroup` from
`src/components/ui/radio-group.tsx`. The class lists and their load-bearing parts are in
`screens.md`; this is which one to reach for.

| The setting is | Use | In the reference |
| --- | --- | --- |
| On or off | `SwitchRow`: a label and a note, the switch at the right. The row is a `<label>`, so a tap anywhere flips it | Confirmations, the dev tools switch |
| One of a few | A `RadioGroup` whose items are rows: each a `<label>` with the radio at the right | The mode on Appearance, the Language list |
| One of a few that must be seen to be picked | A `RadioGroup` of cards | The themes on Appearance |
| Something that happens at a tap | `ActionRow`: a label and a note that reports how it went, read out when it changes | The Version row, "Check for updates" |
| A screen of its own | `HubLink` | The Menu |
| A heading over a group of rows | `SettingsGroup` | Confirmations, both groups on Info, the mode on Appearance |

There is no row that only shows a fact. The version was one once, and became an action when the
owner asked for its notes; the component was then removed. `screens.md` says what such a row is
made of if your app needs one.

What goes wrong without the pattern: a row where only the small switch takes the tap is hard to
hit on a phone, and a row with no note leaves the user to guess what the switch covers.

### Appearance

`src/ui/appearance.tsx`. Two groups:

- **Mode:** System, Light, Dark, as radio rows with an icon each.
- **Theme:** a card for each theme in the registry. Each card carries its own `data-theme`, so its
  three swatches show that theme's colors, in the current mode, whatever theme the app is in.

Load-bearing:

- **The two values are UI SDK preferences** (`usePreference(colorScheme)`, `usePreference(theme)`
  from `src/store/appearance.ts`). Setting one applies it to `<html>` and saves it. The screen
  holds no state of its own, and there is no Save button.
- **Nothing is saved until the user picks.** System must go on following the device, and a saved
  key would end the first visit (see `pwa.md`).
- **A theme's name is a proper name,** the same in every language. The mode words are translated.

A new theme appears here by being added to the registry; this file does not change. How themes
are made, and how the choice is on the page before the first paint, is in `styling-and-themes.md`.

### Confirmations

`src/ui/confirmations.tsx` maps `CONFIRM_IDS` to a `SwitchRow` each.

Load-bearing:

- **The list is the source.** A new confirmation gets its switch by being added to `CONFIRM_IDS`
  (`src/store/const/settings.ts`). The type `ConfirmId` is made from that list
  (`src/store/types/settings.ts`), so the types then demand its default in `DEFAULT_SETTINGS` and
  its label and note in `src/ui/const/confirm.ts`. Keep it that way round. With the type written
  out and the list beside it, an id left out of the list has no switch, the loader drops it, and
  the action asks first for good, with nothing red.
- **Every one starts on.**
- **The switch for the dev tools question is in the same list.** It is a confirmation like the
  others.

How a button reads its switch (`useAsksFirst`, `ConfirmTrigger`) is in `sheets-and-dialogs.md`.

### Language

`src/ui/language-list.tsx`: radio rows, System first, then each language under its own name. It
is in the Menu only when the build offers more than one language. Everything else about it is in
`i18n.md`.

### Info

`src/ui/info.tsx` is two groups:

- **Updates** (`UpdateRows`, `src/ui/update-rows.tsx`): the Version row opens this version's notes
  in the update sheet, and "Check for updates" looks for a new version now and says what it found
  on the line under it. Both are `ActionRow`s. They are the user's way to see the version and the
  owner's only tool, on a phone, for finding out why an update did not come. See `updates.md`.
- **Advanced:** the dev tools switch.

The three lines behind Info's button say, in words for a user, how updates work (a new version
downloads by itself, and it goes in when they choose or when the app is closed) and that the dev
tools change their own save with no undo.

### Dev tools

Four parts.

**The setting.** `devTools` in the saved settings (`src/store/types/settings.ts`), `false` in
`DEFAULT_SETTINGS`. The loader turns it on only when the save holds exactly `true`
(`src/store/settings.ts`), so a damaged save cannot turn the tools on.

**The switch.** `DevToolsSwitch` (`src/ui/dev-tools-switch.tsx`) is a `SwitchRow` on Info. Turning
it on opens a confirmation, unless the user has turned that confirmation off. Turning it off just
turns it off. It is the model for a confirmation that a switch opens: `Confirm` is controlled,
with no trigger inside.

**The guard.** `requireDevTools` (`src/ui/util/require-dev-tools.ts`) is the route's `beforeLoad`:

```ts
export function requireDevTools(): void {
  // the dev server matches routes in Node, which has no save: the browser asks again
  if (typeof window === 'undefined') {
    return;
  }
  if (!loadSettings().devTools) {
    throw redirect({ to: '/menu/info', replace: true });
  }
}
```

- **It reads the save itself,** not React state. A route guard runs outside the app shell that
  shares the settings.
- **It redirects to Info,** the screen where the tools are turned on, and replaces the history
  entry so Back does not bounce.
- **The `typeof window` check** is for the build and the dev server, which match routes in Node,
  where there is no save. The browser runs the guard again.
- **It does not ask which build this is.** `src/ui/__tests__/require-dev-tools.test.ts` says so in
  its name: it goes to Info in every build, a dev build too, until the dev tools are on.

**The page.** `src/routes/_app/menu_.dev.tsx` loads `src/ui/dev-tools.tsx` with `lazy`, so the
page is a chunk of its own and no part of the app's start. The service worker still precaches it
with every other chunk (under 5 KB in the reference), so it opens offline too. What it offers, and
why each is there:

| Tool | What it does | Why it exists |
| --- | --- | --- |
| Items | Replaces the list with 12, 100 or 500 sample items, or empties it | A long list is the first thing that gets slow, and it must be seen long before the owner's own save grows. 500 is the list's cap (see `performance.md`) |
| Layers | Opens three sheets, each from inside the last | A drawer and a dialog stack in different ways, and a mistake there shows no error (see `sheets-and-dialogs.md`) |
| Update sheet | Opens the sheet in each state a user can meet: with notes, many notes, no notes, notes not loaded, already updated, what's new | The dev server has no service worker, and on a phone there is no way to make an update happen on demand |
| Start over | Deletes every key of the app and loads `/` | To start any check from an empty save, and to see the first-visit page again in a browser tab. The installed app never shows that page |

Load-bearing in the page:

- **Start over deletes by the key prefix and then does a full page load.** A navigation inside the
  app would leave state in memory, and the next save would write it back.
- **The update previews are data** (`UPDATE_PREVIEWS` in `src/ui/const/dev-tools.ts`), one entry
  for each state. A new state of the sheet gets an entry there.
- **Each preview opens a fresh sheet** (a `key` that counts the openings), so one left on
  "Updating…" does not come back that way.
- **The tools act at once.** There is no confirmation on the page: the question was asked when the
  tools were turned on.

**What it costs.** Any user who finds the switch can turn the tools on and change their own save.
The owner accepted that, and the confirmation says what the tools do. In `pnpm dev` you turn them
on once for each browser, like anyone else.

When a bug shows only on the phone, the first step is often a tool here. lembrar's owner asked
for exactly that when sound failed on an iPhone and nowhere else: a page, reached from the
settings, with everything needed to see what the device was doing.

### Add a setting

1. Add the field to `Settings`, its default to `DEFAULT_SETTINGS`, and its repair to the loader
   (`state-and-storage.md`). An old save without the field must load.
2. Add a setter in three places, next to `setConfirm` and `setDevTools` in each: the store function
   in `src/store/settings.ts`, the action's type in `AppState` (`src/ui/types/app.ts`), and the
   action itself in `src/ui/app.tsx`.
3. Put it on a screen. A new group on an existing screen is a `SettingsGroup`. A new screen is a
   route file, a component, a `HubLink` in the Menu with a status helper, and the lines behind its
   info button.
4. Add the texts to the English file and run `pnpm i18n:sync` (`i18n.md`).
5. If the row only makes sense in some builds or states, guard the route with the same test that
   shows the row.
6. Look at it at 375px and 1280px, in light and in dark, with the switch in both states. In xcats
   a switch whose thumb could not be seen against its track when off was caught only because the
   agent looked at screenshots.

### Add a dev tool

1. Add a `Tool` block to `src/ui/dev-tools.tsx`: a title, one line on what it does, its buttons.
2. Keep its texts in English and out of the translation files.
3. Keep its code inside the page's chunk. Nothing outside may import from it, or the code moves
   into the main bundle.
4. If it changes a save, change it through the app's own functions, so that the screen updates.

### What was set aside

| Alternative | Why not |
| --- | --- |
| Dev tools only in dev builds (`import.meta.env.DEV`) | The first form in xcats. The tools were then missing from the installed app on the phone, which is where they were needed |
| Dev tools as a dialog, and experiments behind a query flag | Both were tried in xcats and became routes: a place in the app is a route |
| A dev-only entry among real choices, shown only in dev builds | Rule 11 |
| One long settings page | Rule 1. lembrar's first settings screen was one page and was rebuilt as an index with a route for each section |
| A Save button | Rule 4 |
| Reading the settings from React state in the route guard | The guard runs outside the shell that holds them |

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `src/ui/menu.tsx` | Changed: the rows, to your screens | The hub: one row for each screen, with live status words and conditions |
| `src/ui/rows.tsx` | As it is | `HubLink`, `SettingsGroup`, `SwitchRow`, `ActionRow` |
| `src/ui/util/settings.ts`, `src/ui/__tests__/settings.test.ts` | Changed: the status words of your settings | The status words of the rows, and their test |
| `src/ui/use-appearance.ts` | Changed: with one theme, the mode alone | The Appearance row's words |
| `src/routes/_app/menu.tsx`, `src/routes/_app/menu_.appearance.tsx`, `src/routes/_app/menu_.confirmations.tsx`, `src/routes/_app/menu_.info.tsx` | As it is | A hub route and thin sub-screen routes |
| `src/routes/_app/menu_.language.tsx` | As it is, with a second language | A route that redirects when its row would not show |
| `src/routes/_app/menu_.theme.tsx` | As a model | A moved screen's redirect |
| `src/ui/appearance.tsx` | Changed: with one theme, without the Theme group | Mode rows, theme cards |
| `src/ui/const/appearance.ts`, `src/store/appearance.ts` | As it is | The modes; the two preferences |
| `src/ui/confirmations.tsx` | As it is | A switch for each confirmation, from one list |
| `src/ui/const/confirm.ts` | Changed: your confirmations | The words of each switch |
| `src/ui/language-list.tsx` | As it is, with a second language | Radio rows with System first |
| `src/ui/info.tsx`, `src/ui/update-rows.tsx` | As it is | The Info screen |
| `src/ui/dev-tools-switch.tsx` | As it is | A switch that asks first |
| `src/ui/util/require-dev-tools.ts`, `src/ui/__tests__/require-dev-tools.test.ts` | As it is | The guard, and its test |
| `src/routes/_app/menu_.dev.tsx` | As it is | The lazy chunk and the guard on the route |
| `src/ui/dev-tools.tsx`, `src/ui/const/dev-tools.ts` | Changed: your sample data and your tools | The page and its tools |
| `src/ui/dev-layers.tsx` | As it is | The Layers bench |
| `src/store/dev-seed.ts`, `src/store/__tests__/dev-seed.test.ts` | As a model | The sample data |
| `src/store/settings.ts`, `src/store/types/settings.ts`, `src/store/const/settings.ts` | Changed: the fields and the confirmations your app has | The saved settings and their defaults |
| `src/ui/const/rules.ts` | Changed: the lines of your own screens | The lines behind each screen's info button |
| `src/ui/sub-screen.tsx` | As it is | The frame every one of these screens uses |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| The dev tools could not be reached in the installed app on the phone | They were compiled out of production builds | Rule 8: in every build, turned on by a setting |
| A bug showed only on an iPhone and there was nothing to look at it with (lembrar) | No tool on the device, and no inspector without a Mac | Rule 8. A dev tools page that is already there, to add to |
| A test language showed in the Language list in dev builds, and the owner had it removed | A dev-only option among a user's choices | Rule 11 |
| The settings screen was built from nothing in each app, and rebuilt in the first | No pattern to start from | Rule 1, and the Menu in the shell from the first day |
| A switch's thumb could not be seen when it was off (caught before merge) | The theme's colors for the off state had not been looked at | "Add a setting", step 6 |
| A slow list was found only when the owner's own data had grown | Nobody had tried a large save | The Items tool seeds one |

## What to re-check because tools change

Last verified here: `@ui-sdk/react` and `@tanstack/react-router` as installed in the reference
app, December 2026.

- **The preferences API of the UI SDK.** `usePreference`, `createColorScheme` and
  `createPreference` are a beta library's names. The docs that match the installed version are in
  the package:

  ```sh
  ls node_modules/@ui-sdk/react/docs/
  grep -rl 'usePreference' node_modules/@ui-sdk/react/docs/ | head
  ```

- **`focusableWhenDisabled` and the unstyled `Button`.** `ActionRow` relies on both. After a UI
  SDK upgrade, tab to a disabled action row and check that it still takes focus and its note is
  read.
- **`beforeLoad` and `redirect`.** They are the router's. If a guard stops redirecting after an
  upgrade, read the router skill in the package (`app-shell.md` says where).
- **That the dev tools are still a chunk of their own.** After a change to the page or its
  imports:

  ```sh
  pnpm build
  ls dist/client/assets | grep -c '^dev-tools-'   # 1
  ```

- **That the previews cover every state of the update sheet.** After a change to
  `src/ui/update-sheet.tsx`, open each preview on the dev tools page, on a phone and at 1280px.

## Where it came from

- The Menu as the fifth section, rows across the full width, the Confirmations screen: xcats PRs
  #83 and #88. The owner gave the look by a screenshot of another app's settings list, as a rough
  idea and in the app's own colors.
- Info, the version row, "Check for updates", and dev tools behind a setting in every build: xcats
  PR #115.
- Dev tools as a route: xcats PR #53. Dev tools for local use only, the form that was reversed:
  xcats PR #24.
- The settings index with a route for each section, and a debug page reached from the settings:
  lembrar (the second is its PR #55).
- The Appearance screen with modes and themes: lembrar's theme system, PR #53.
- New in the reference app: the Appearance screen in this form, the Layers tool, and the previews
  "Many notes" and "What's new".

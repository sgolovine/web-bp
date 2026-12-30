# Pitfalls

## What it is and when you need it

Everything that broke in the owner's two apps, lembrar and xcats, and would break again in a new
one: the symptom, its root cause, the rule that now prevents it, and the guide that holds the
rule.

Use it two ways:

- **You have a symptom.** Search this page for a word from what you see: "gap", "update", "flash",
  "blank", `ERR_PNPM_IGNORED_BUILDS`, "offline", "zoom". Read the row, then open the guide in its
  last column. Do not fix from the row alone: the guide has the load-bearing details.
- **You are about to build an area.** Read that area's rows first. Each one cost the owner at
  least one round of reporting a bug.

Almost every row happened in one of the two apps, or while web-bp was built. A few are traps that
have not bitten yet and will; their symptom starts with "Trap:". Bugs that belonged to one app's
own features (the game in xcats, the lessons in lembrar) are left out. Paths are under
`reference/`.

**One lesson runs through the whole page.** The bugs that took longest showed only in the
installed app on an iPhone, and every agent tested in desktop Chromium. So: use the patterns as
they are, do not change one you cannot test, and say in every report what was not checked on a
device.

## Areas

- [On an iPhone](#on-an-iphone)
- [The bottom bar and navigation](#the-bottom-bar-and-navigation)
- [Screens](#screens)
- [Sheets, dialogs and toasts](#sheets-dialogs-and-toasts)
- [Loading, routes and the URL](#loading-routes-and-the-url)
- [Colors, themes and CSS](#colors-themes-and-css)
- [Saved data](#saved-data)
- [Settings, Info and dev tools](#settings-info-and-dev-tools)
- [Languages](#languages)
- [Install and offline](#install-and-offline)
- [Updates](#updates)
- [Releases and user notes](#releases-and-user-notes)
- [CI and deploy](#ci-and-deploy)
- [Installs, pnpm and the scaffold](#installs-pnpm-and-the-scaffold)
- [Performance](#performance)
- [Code style and lint](#code-style-and-lint)
- [Working with the owner](#working-with-the-owner)

## On an iPhone

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| A gap under the bottom bar on iOS: a strip of empty page, about 59 points tall, below the bar. Installed app only; Safari and desktop look right | The status bar style `black-translucent`. iOS then reports a viewport that is short by the top safe area | An opaque status bar style, with the comment beside the tag kept (xcats PRs #25 and #31) | [mobile-and-ios.md](mobile-and-ios.md), "The status bar trap" |
| The same gap after a fix that changed the shell from `h-dvh` to `fixed inset-0` | The diagnosis blamed `dvh`. Both are sized to the same short viewport | For a bug that shows only in the installed iOS app, compare the head tags and the manifest with an app that works before touching layout CSS | [mobile-and-ios.md](mobile-and-ios.md), "The status bar trap" |
| A changed status bar tag, `apple-*` tag, manifest or icon seems to do nothing on the phone | iOS reads them when the app is installed | Remove the icon from the Home Screen and add it again before you judge the change | [mobile-and-ios.md](mobile-and-ios.md), [pwa.md](pwa.md) |
| The header or the bottom bar sits under the notch in landscape; the line under the header stops short of the edge beside the notch | Left and right safe-area insets not handled; a sticky header inside the body's side padding | The body and the fixed bar pad the sides; headers take negative side margins with the inset added to their padding | [mobile-and-ios.md](mobile-and-ios.md), "Safe areas" |
| The page zooms when a text field is tapped and stays zoomed | iOS Safari zooms into a focused field whose text is under 16px | Text fields are 16px on phones (`text-base md:text-sm`). Never disable zoom to hide it | [mobile-and-ios.md](mobile-and-ios.md), "Text fields" |
| A gray flash on tap; a bar item or label can be selected, long-pressed into a preview, or dragged | The tap rules were on a selector the new elements did not match | The tapped element carries its own tap classes | [mobile-and-ios.md](mobile-and-ios.md), "Taps"; [navigation.md](navigation.md) |
| A row, a switch's label or a bar item shows nothing while a finger is on it | It has a `hover:` and no `active:`, and the tap highlight is off | An `active:` class beside every `hover:` | [mobile-and-ios.md](mobile-and-ios.md), rule 8 |
| A small button (a text button in a status row, a close cross) is hard to hit | It is drawn at 28px or 32px, and its target is no bigger | `size="icon-xl"`, or `TAP_AREA`, which grows the target and not the look | [mobile-and-ios.md](mobile-and-ios.md), rule 11 |
| The keyboard's key says "next" and the form is sent | `enterKeyHint` was set to what was wished, not to what the key does there | `done` on a one-line field in a form; none on a `<textarea>` | [mobile-and-ios.md](mobile-and-ios.md) |
| A row stays highlighted after a tap | A hand-written `:hover` rule that applies on touch screens | Use Tailwind's `hover:`, which only applies where a pointer can hover, with an `active:` beside it | [mobile-and-ios.md](mobile-and-ios.md), "Hover" |
| A dialog opens too high on iPhone, partly under the status bar, with its backdrop cut off | It was rendered inside a bar with `backdrop-filter`, which becomes what the dialog is placed against | Never render a dialog inside an element with `backdrop-filter` (xcats PR #27) | [sheets-and-dialogs.md](sheets-and-dialogs.md), rule 6 |
| A child that should fill a button does not, in Safari only | WebKit does not stretch the flex items of a `<button>` | Give the child `w-full` and `self-stretch`, or make the button itself the flex row as in `reference/src/ui/rows.tsx` | [screens.md](screens.md) |
| A switch whose thumb cannot be seen when it is off | A themed control was looked at in one state only | Look at every control in both states, in light and in dark | [mobile-and-ios.md](mobile-and-ios.md) |
| A user installed the app on an iPhone and found it empty; their data in Safari was not there | Safari and the installed app have separate storage | The first-visit page says to install first; the first-visit page is skipped in the installed app | [pwa.md](pwa.md), rule 13; [mobile-and-ios.md](mobile-and-ios.md), "Storage on iOS" |
| Trap: saved data is gone after a week or two in Safari | Safari on iOS can delete a site's storage after seven days without a visit | The install hint in Safari, `navigator.storage.persist()` after the first action worth keeping, and loaders that never throw | [mobile-and-ios.md](mobile-and-ios.md), "Storage on iOS" |
| "Works" in every report, and the bug is on the owner's phone | No agent has a device. Chromium at 375px is not an iPhone | Say what was not checked on a device, and hand the owner the device checklist | [mobile-and-ios.md](mobile-and-ios.md), "The device checklist" |

## The bottom bar and navigation

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| The bottom bar looks far too tall in the installed iPhone app | Not the bar: the status bar style. See the first row of "On an iPhone" | An opaque status bar style | [mobile-and-ios.md](mobile-and-ios.md), "The status bar trap" |
| The fifth bar item is clipped at 320px | Horizontal padding on each link | No side padding on the bar's links; five items at most | [navigation.md](navigation.md), rule 11 |
| A filter in the URL un-lights its section in the bar, or a section link is lit only on its own path | The link carries a search of its own, which the router compares, or it was given `exact: true` | `activeOptions` on the section links: `includeSearch: false`, and `exact` for `/` only | [navigation.md](navigation.md), rule 6 |
| A new section is missing from one of the places that list sections | No single table of sections | One sections table draws the bar, the drawer and the header | [navigation.md](navigation.md), rule 1 |
| The first section's link in the bar is dark on that section's own sub-screens | The section is at `/`, and no path is below `/` for the router's active check | A first section with screens below it gets a path of its own, and `/` redirects to it. Never `aria-current` by hand | [navigation.md](navigation.md), rule 18 |
| A new full-screen screen still shows the bottom bar | Its path was missing from one of three lists of paths | The route says it itself, `staticData: { fullScreen: true }`, and one hook reads it | [app-shell.md](app-shell.md), rule 8 |
| The desktop navigation was rebuilt three times in two weeks | Its shape was never settled with the owner | The settled form: from `md`, a menu button in the header opens a drawer from the left. Ask before building anything beyond it | [navigation.md](navigation.md), rule 14 |
| About 30 `!important` warnings from the linter on every pull request | Bar styles fighting a copied tab component's classes; a global class forcing a size onto `Button` | No `!important`: a variant on the component, and the `ui-sdk` layer declared first | [styling-and-themes.md](styling-and-themes.md); [navigation.md](navigation.md), rule 16 |
| A toast covers the bottom bar | Its position did not know about the bar | `--bottom-nav-space` in the toaster's class | [sheets-and-dialogs.md](sheets-and-dialogs.md) |

## Screens

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| A screen so full of text and controls that there was no room left to pick things | Tabs across the top, then filters, chips and a paragraph of rules under them | One job per screen, no tabs, and rules behind an info button (xcats PRs #76, #77) | [screens.md](screens.md), rules 2 and 13 |
| Tabs were removed and a row of links took their place | The same thing under another name | Secondary actions sit behind one menu button on phones | [screens.md](screens.md), rule 2 |
| After an action the card grows, everything below jumps, then jumps back | A status panel was inserted above the buttons | Nothing moves after an action: two states share one grid cell (xcats PR #54) | [screens.md](screens.md), rule 16 |
| `focus()` does nothing right after two elements swap | The hidden one used `invisible`, and `transition-all` animated `visibility` | Hide with `opacity-0` and `inert` | [screens.md](screens.md) |
| A bar at the bottom grew with every pick and covered the content | It wrapped | One line, one height | [screens.md](screens.md), rule 18 |
| The app froze in a full-screen flow and had to be killed | The only button was disabled until a render finished, and there was no cross | Every full-screen task has a way out that always works (xcats PR #85) | [screens.md](screens.md), rule 6 |
| A list is too short, then too long, then cut off on another phone | Its height was a magic number such as `calc(100dvh - 16rem)` | The full-height page: write no heights; the shell gives the page the space between the bars | [screens.md](screens.md), rule 17 |
| The restored scroll position points at the wrong rows | A scrollbar appeared once the list was long, and the list re-flowed narrower | `[scrollbar-gutter:stable]` on the list (xcats PR #58) | [screens.md](screens.md) |
| Scroll position lost on Back, or restored and then lost again | The section was its own scroller, and its content laid out after the router restored | The page scrolls, not a container | [app-shell.md](app-shell.md), rule 13 |
| The main button looks different on each screen | It was styled where it was used | One component for the big button | [screens.md](screens.md), rule 7 |
| A feature was built and merged, and there was no way to reach it in the app | No link to it | A way to reach it is part of "done" | [working-with-the-owner.md](working-with-the-owner.md), "When you finish" |

## Sheets, dialogs and toasts

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| A bottom sheet opened from a dialog appears behind it | Two overlay systems: the browser's top layer (UI SDK) and `z-index` (vaul) | The drawer wrapper puts vaul in the top layer (xcats PR #59) | [sheets-and-dialogs.md](sheets-and-dialogs.md) |
| A sheet vanishes without its slide-out | The wrapper was hidden the moment `open` turned false | The wrapper is shown while it has children | [sheets-and-dialogs.md](sheets-and-dialogs.md) |
| With Reduce Motion on, every sheet still slides in and out | vaul has no reduced-motion handling, and no class can override its stylesheet | The plain CSS block in `reference/src/css/index.css`, outside any layer | [sheets-and-dialogs.md](sheets-and-dialogs.md) |
| After a sheet opens, Tab moves through the page under it | vaul leaves focus on the trigger | `autoFocus` is on in the wrapper | [sheets-and-dialogs.md](sheets-and-dialogs.md) |
| Pressing outside a confirmation that was opened from a drawer does nothing | The drawer was registered as a persistent layer | The observer wrapper, not `bindPersistentLayer` | [sheets-and-dialogs.md](sheets-and-dialogs.md) |
| A drawer over a dialog shows and cannot be used, or the other way around | They were mounted apart, so one made the other inert | What a drawer opens renders inside its content | [sheets-and-dialogs.md](sheets-and-dialogs.md), rule 4 |
| The browser's own "confirm" box in an installed app | `window.confirm()` | A `Confirm` component, never the browser's | [sheets-and-dialogs.md](sheets-and-dialogs.md), rule 7 |
| A centered popup for a question on a phone, redone as a bottom sheet four days later | An agent chose a centered dialog where the app already had a bottom sheet | One responsive sheet: a bottom drawer on phones, a dialog from `md` | [sheets-and-dialogs.md](sheets-and-dialogs.md), rule 8 |
| "A new version is available" as a toast with a button | A decision was put in a toast | A decision gets a sheet; a toast only reports (xcats PR #80) | [sheets-and-dialogs.md](sheets-and-dialogs.md), rule 14; [updates.md](updates.md) |
| `shadcn add` never returns, or returns at once with no new file | It asks whether to overwrite a component you have, and `-y` does not answer that | `printf 'n\n' \| pnpm exec shadcn add <name> -y`; never `-o` | [stack.md](stack.md) |
| A component fresh from `shadcn add` fails lint and the i18n lint | Generated code has a `let`, reassignments and English typed in | Take the reference's local changes: generate, format, `diff` against its file | [stack.md](stack.md) |
| `shadcn add sonner` fails with a registry error | There is no `sonner` for the `ui-sdk` base | Use `toast` | [stack.md](stack.md) |

## Loading, routes and the URL

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| React errors #418 and #422 (hydration) on load | The prerendered shell had no route content and the first client render had some, because it read `localStorage` | Routes render inside `ClientOnly` | [app-shell.md](app-shell.md), rule 3 |
| React error #418 on a direct load of any route other than `/` (lembrar) | One shell, prerendered for `/`, hydrated on every route, and it rendered navigation that depended on the location | Rule 3. If chrome is ever prerendered, its first render must not depend on the location or the browser | [app-shell.md](app-shell.md) |
| Trap: the build fails with "window is not defined" | Something in the root route's render path touched a browser global, and the build renders the shell in Node | Nothing in the root route's render path touches `window`, `document`, `localStorage`, `navigator` or `matchMedia` | [app-shell.md](app-shell.md), rules 2 and 4 |
| A preview server is still running after it was stopped | It was stopped by a command's text, which ended only pnpm or the script's shell; or only `workerd` was ended, which Wrangler starts again | Stop it by the port: find the listener with `ss -ltnp`, end its parent (Wrangler), then look at the port | [ci-and-deploy.md](ci-and-deploy.md), "See it locally the way Pages serves it" |
| "Missing getServerSnapshot" under `vite preview`; an unknown path answers 404 there | `vite preview` starts the framework's server, which renders in Node. It is not the host | The `preview` script serves the build the way the host does: `wrangler pages dev dist/client`, with `_headers` copied in | [app-shell.md](app-shell.md); [ci-and-deploy.md](ci-and-deploy.md), "See it locally the way Pages serves it" |
| Trap: the build has `_shell.html`, no `index.html`, and the host shows nothing at `/` | The default name of the prerendered shell | `prerender.outputPath: '/index.html'` | [app-shell.md](app-shell.md), rule 1 |
| `pnpm typecheck` and `pnpm build` fail right after a route file was added: "not assignable to parameter of type 'keyof FileRoutesByPath'" | `src/routeTree.gen.ts` is written by the dev server or `vite build`, and the build type-checks first | Run `pnpm dev` once, or `pnpm exec vite build`, and commit the file | [app-shell.md](app-shell.md) |
| An unknown URL shows the router's default not-found page | The router does not render the app for every path | The root route's `notFoundComponent` sends the user home | [app-shell.md](app-shell.md), rule 9 |
| A screen that throws, or whose chunk did not load, shows the router's bare error text, in English, with no way on | No error screen was set, so the router had nothing of the app's to show | One plain error screen as the router's `defaultErrorComponent`, with a Reload button, free of app state and lazy chunks | [app-shell.md](app-shell.md), rule 14 |
| A filter in the URL with an unknown value crashes a screen | The validator returned only the valid keys, and the router merged the raw value back in | A validator returns every key, `undefined` for a bad value | [app-shell.md](app-shell.md), rule 10 |
| An old link with a renamed search param opens the default view | The validator dropped the old key before the redirect could read it | The old key stays in the validator; a moved screen comes with a redirect and a test | [app-shell.md](app-shell.md), rule 12 |
| A filter, a sort order and a scroll position are lost on leaving a screen | View state lived in component state, and the screen unmounted | View state that a link, Back or a reload should keep lives in the URL | [state-and-storage.md](state-and-storage.md) |
| The dev server prints a warning on start | Relative imports without the `.ts` extension in `vite.config.ts` and the scripts it loads | Write the extension in config-time imports. Noise is a defect: leave commands quiet | [code-style.md](code-style.md) |

## Colors, themes and CSS

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| A white flash on load in dark mode: a dark device shows a light page first | The mode was set from a React effect, which runs after the first paint | An inline script sets `data-color-scheme` and `data-theme` on `<html>` before the first paint, and the theme's CSS is inlined in `<head>` | [styling-and-themes.md](styling-and-themes.md), "Saving and the first paint" |
| A white bar over a dark app: the browser's bar has the wrong color in one mode | Two `theme-color` tags were returned from `head()`, and the router keeps one meta per name | Both tags are in the shell's JSX (lembrar, PR #53) | [styling-and-themes.md](styling-and-themes.md) |
| Nothing could switch themes; `dark:` classes were dead code; one color change meant three edits | A dark-only app with colors typed by hand | Tokens only, values in theme files, `theme-color` computed from the theme | [styling-and-themes.md](styling-and-themes.md) |
| A class will not win over a component's style | Styling over another component's classes | A variant on the component. The layer order makes `!important` unnecessary | [styling-and-themes.md](styling-and-themes.md) |
| CSS layer instructions did not match the installed UI SDK | A copy of the UI SDK's skill was kept in the repository and went stale (lembrar) | Read the skill inside `node_modules`, never a copy | [styling-and-themes.md](styling-and-themes.md); [stack.md](stack.md), rule 3 |
| A stylesheet imported outside `src/css` passed the lint | The rule matched `'./x.css'` and not `'./x.css?url'` | The reference's plugin matches both | [code-style.md](code-style.md) |
| One font shipped 38 files | `@fontsource/<font>/400.css` loads every subset | Import one subset, and look at what the build emits when you add a font | [styling-and-themes.md](styling-and-themes.md) |

## Saved data

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| A blank page where storage is blocked (site data off, some private modes) | Reading `localStorage` throws there | The storage gate: `ensureStorage` runs before anything renders, and a file that reads a save as it loads reads it through `readJson` | [state-and-storage.md](state-and-storage.md); [app-shell.md](app-shell.md), "The gates" |
| A failed write blanks the app or leaves every button dead | `localStorage.setItem` unguarded, in places inside a state updater | Every write goes through the guarded writer; store functions run in event handlers, not in updaters | [state-and-storage.md](state-and-storage.md) |
| A change shows on screen and is gone at the next launch, with no word about it | The write failed (storage full, or blocked in a private window), the guard caught it, and nothing told the user | The one writer tells a listener, and one toast says the change was not saved | [state-and-storage.md](state-and-storage.md), "A save that fails" |
| Trap, found in a review of the reference app: in a browser that blocks storage everything seems to save and is gone at the next launch | The storage gate gives the app a storage in memory, the write to it works, and so no failure was reported | The storage in memory carries a mark, and `writeJson` tells the listener at the first save there | [state-and-storage.md](state-and-storage.md), "When storage is blocked" |
| After a save that failed, switching the language threw away the settings that were not saved | An action that finished after a wait read the save from storage, which was then older than what the app held | After a wait, act on the state the app holds then, not on storage and not on the render that started the action | [state-and-storage.md](state-and-storage.md) |
| A saved field could not change its meaning without losing the old value | The saves had no version (lembrar) | A version in every key and every saved object from the first commit | [state-and-storage.md](state-and-storage.md) |
| A removed feature left data in old saves | Features come and go | Loaders build the next save from the fields they know, field by field; they never reject a whole save | [state-and-storage.md](state-and-storage.md) |

## Settings, Info and dev tools

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| The dev tools could not be reached in the installed app on the phone | They were turned on by environment and compiled out of production builds | Dev tools are in every build and on in none: a setting on Info turns them on (xcats PR #115) | [settings-and-info.md](settings-and-info.md), rule 8 |
| A bug showed only on an iPhone and there was nothing to look at it with (lembrar) | No tool on the device, and no inspector without a Mac | A dev tools page that is already in the app, to add to | [settings-and-info.md](settings-and-info.md), rule 8 |
| The settings screen was built from nothing in each app, and rebuilt in the first | No pattern to start from | The Menu is a hub of rows from the first day, and each settings screen is a route of its own | [settings-and-info.md](settings-and-info.md), rule 1 |
| A test language showed in the Language list, and the owner had it removed | A dev-only option among a user's choices | Nothing for developers appears among a user's choices | [settings-and-info.md](settings-and-info.md), rule 11 |
| A slow list was found only when the owner's own data had grown | Nobody had tried a large save | The dev tools seed a large save | [settings-and-info.md](settings-and-info.md); [performance.md](performance.md), rule 16 |

## Languages

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| Adding a second language took eleven pull requests (xcats, between PRs #100 and #112) | Every text had been typed into a component | The i18n foundation and its lint from the first commit, even with English only | [i18n.md](i18n.md) |
| English flashes before the user's language | Translations loaded after the first render | The `Translated` gate renders nothing until the language is loaded; English is in the bundle | [i18n.md](i18n.md) |
| Another language is missing plural forms it needs | `i18next-cli sync` copies English's plural forms | The repository's own sync script, and `locales: ['en']` in the tool's config | [i18n.md](i18n.md) |
| One language's files are picked up by another's pattern | `pt` is the start of `pt-BR` | Translation chunks are named with a dot after the code, and a test checks it | [i18n.md](i18n.md); [pwa.md](pwa.md) |
| A text slips past the lint | It was in a `.ts` file or inside `? :` | The blind spots are written down; look there by hand | [i18n.md](i18n.md) |
| A test language shows up among the user's choices | A dev thing sat in a user's list | Dev things never sit in a user's list | [i18n.md](i18n.md) |
| A translation shipped that no fluent reader had checked | Nobody could check it | A language is `draft` until checked, and the owner makes that change | [i18n.md](i18n.md) |
| British spelling in the English text | The agent's default | American English, in the app, comments and docs | [i18n.md](i18n.md); [code-style.md](code-style.md) |

## Install and offline

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| No service worker in the build | `vite-plugin-pwa` writes no `sw.js` in a TanStack Start build, and the shell is written after the client build | `workbox-build` in a script that runs after `vite build` | [pwa.md](pwa.md), rule 1 |
| A file is missing offline and the build was green (lembrar) | Workbox leaves a file over 2 MiB out of the precache and only warns | Any Workbox warning fails the build | [pwa.md](pwa.md), rule 3 |
| A screen opens offline only if it was visited before | Its chunk was not in the precache, and there is no caching at runtime | Precache the whole site | [pwa.md](pwa.md), rule 2 |
| A blank page where the first-visit page should be, offline or right after a deploy | Its lazy chunk could not be loaded | The `catch` on the import: the app starts in its place | [pwa.md](pwa.md) |
| Trap: after the first-visit page's file is renamed, every user downloads that page with the precache, and the build is green | The chunk is left out of the precache by its file name, and the check looked for the same name | The service worker build fails when no file has that name | [pwa.md](pwa.md), "What is cached, and what is not" |
| Trap: nothing about offline or updates can be seen in `pnpm dev` | The dev server registers no service worker | Check offline and updates on the build | [pwa.md](pwa.md), "Check it offline" |
| Trap: a phone on the local network gets the app with no service worker | A service worker needs HTTPS; `http://localhost` is the only exception | Install, offline and updates on a phone need the deployed site | [pwa.md](pwa.md) |
| An icon tool stayed in the dependencies for a job done once (lembrar) | It was added to make the icons and never removed | Icons are made once and committed. No icon tool is a dependency | [pwa.md](pwa.md), rule 9 |
| Browser checks failed the day the first-visit page arrived | The page stood in front of the app | Check scripts set the "started" key before the page loads | [pwa.md](pwa.md); [updates.md](updates.md) |

## Updates

It took four rounds in xcats before updates arrived. [updates.md](updates.md) has a section
"Debug: the update never shows"; start there when one is missing.

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| The update never shows in the installed app. A deploy never reached it, and the owner deleted and reinstalled it | The browser looks for a new worker only on a navigation, and an installed app on iOS resumes from memory | The app calls `registration.update()` itself: on resume, on reconnecting and every five minutes | [updates.md](updates.md), rule 2 |
| An update found right after a push was missed for half an hour | Checks ran every 30 minutes, and a failed check was not retried | Every five minutes, and a retry after 30 seconds | [updates.md](updates.md), rule 2 |
| The first update in a session is offered, later ones never; a download that failed and then worked is never offered | `workbox-window` treats an update found over a minute after registration as another tab's, announces one and stops listening | Listen to the browser's own `updatefound` and `statechange`; the listener stays | [updates.md](updates.md), rule 3 |
| A second version downloaded and the sheet did not notice | Every offer passed the same `accept` function, so React saw no change | A new `{ accept }` object for each offer | [updates.md](updates.md), rule 4 |
| The app is on the new version at the next launch, with no word about it | A downloaded worker activates when the app is fully closed | The last version seen is saved, and `WhatsNew` shows the notes | [updates.md](updates.md), rule 11 |
| The update button does nothing | Another tab had already activated the worker: nothing was waiting and no event came | No waiting worker means reload now; a five-second fallback | [updates.md](updates.md), rule 6 |
| A reload nobody asked for on a first visit | With `clientsClaim`, the first install also fires `controllerchange` | Reload only after the user accepted an update | [updates.md](updates.md), rules 5 and 7 |
| Closing the update notice was final until the app was restarted | A toast has no second chance | "Later" is saved and runs out | [updates.md](updates.md), rule 10 |
| One tap on "Later" silenced six deploys in a day | "Later" was saved as a date, not for a version | "Later" is saved with the version; a newer one is offered at once | [updates.md](updates.md), rule 10 |
| Every user is prompted to update after a push that changed only docs | Every build differs, so every deploy is a new worker | Deploy only when a release was made | [updates.md](updates.md), rule 14; [ci-and-deploy.md](ci-and-deploy.md) |
| The update sheet opened over a full-screen task, where a reload would lose the user's work | The "quiet moment" had its own list of paths, and the new screen was not on it | `staticData.fullScreen` on the route is the one source | [updates.md](updates.md), rule 9 |
| The notes of the new version cannot be shown, or old notes show forever | The running app and its cache are the old version, and `releases.json` was in the precache | `releases.json` stays out of the precache and is fetched with `no-store` and a five-second limit; it never blocks the update | [updates.md](updates.md), rule 8; [pwa.md](pwa.md), rule 5 |
| Twelve unit tests passed while updates were broken | They ran against a fake of the library | `pnpm check:updates` runs a real update on the production build in Chromium | [updates.md](updates.md), rule 15 |
| The update check broke when unrelated UI changed | It finds controls by their English names, and its offline scenario finds each screen by one of its English texts | `locale: 'en-US'` in the check; run it after changing an English text, and correct the text in the script | [updates.md](updates.md); [pwa.md](pwa.md), "Check it offline" |
| A fix to the update code seems not to work | The release that ships the fix arrives through the old code | Wait one more release before judging | [updates.md](updates.md) |
| Trap: on an older browser the update sheet never opens by itself, and "Check for updates" says an update is ready while nothing opens | The wait for a quiet moment called an API that browser lacks (`AbortSignal.any`, in Safari only from 17.4). It threw inside an effect, where nothing reports it | Nothing in the wait throws; it uses no API newer than the oldest browser the app supports; its test runs with that API missing | [updates.md](updates.md), "The quiet moment" |

## Releases and user notes

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| A pull request changed the app and told users nothing | Agents forget the note | `pnpm release:check` in CI on every pull request; the one line `Internal` when there is nothing to say | [releases-and-changelogs.md](releases-and-changelogs.md) |
| A change never reached users | Its path was not in `APP_PATHS`, so it made no release | Add a path when the build starts to read a new one. No check can find this | [releases-and-changelogs.md](releases-and-changelogs.md), rule 8 |
| The release step read the wrong text as the version | Run through `pnpm`, a script's output can carry a line pnpm printed | The workflow calls `node_modules/.bin/tsx` directly, and the script prints only the version | [releases-and-changelogs.md](releases-and-changelogs.md), rule 11 |
| The folder for pending notes vanished after a release | git keeps no empty folders | `changelog/pending/.gitkeep`, which the script leaves | [releases-and-changelogs.md](releases-and-changelogs.md) |
| The release script finds no last version | No release tag in a new repository, or a clone without tags | Push the first tag before the first deploy; `fetch-depth: 0` in the workflow | [releases-and-changelogs.md](releases-and-changelogs.md), rule 14 |
| A release would have counted the same changes twice | A release was written and not committed, so `package.json` was ahead of the tag | The script refuses to run in that state | [releases-and-changelogs.md](releases-and-changelogs.md), rule 13 |
| The changelog has one line for a whole pull request | Squash merge | Merge with a merge commit; the changelog is made from the commit subjects | [releases-and-changelogs.md](releases-and-changelogs.md), rule 10 |
| A burst of releases, each prompting every user, and 6 to 8 minutes of checks for each | A stack of pull requests merged one at a time | Land related pull requests together | [working-with-the-owner.md](working-with-the-owner.md) |

## CI and deploy

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| The deploy fails with `ERR_PNPM_IGNORED_BUILDS`, 14 runs in a row from the merge that added the workflow (xcats) | The wrangler action (`cloudflare/wrangler-action`) was given `wranglerVersion`, installed Wrangler itself with pnpm, and pnpm refused `workerd`'s install script. The workflow had been merged untested | `wrangler` is a dev dependency, the action gets no `wranglerVersion`, and `workerd` has a build decision in `pnpm-workspace.yaml` | [ci-and-deploy.md](ci-and-deploy.md), rules 6 and 7; [stack.md](stack.md) |
| Deploy runs fail from the first merge: no secrets, no variable, no Pages project (xcats, and 18 runs in lembrar) | The workflow reached `main` before what it needs existed | The owner's one-time setup comes first. A workflow that cannot pass yet is not merged | [ci-and-deploy.md](ci-and-deploy.md), rule 1; [start-a-new-app.md](start-a-new-app.md) |
| The first deploy fails late, after its release was pushed: there is no Pages project | The workflow does not create it, and its "Check the setup" step sees only the two secrets and the variable, not the project or the first tag | Step 1 of the setup: `wrangler pages project create`, before the workflow is merged | [ci-and-deploy.md](ci-and-deploy.md), "Set it up" |
| The owner could not create the API token without help | The dashboard offers many permissions | Name the one: Account, Cloudflare Pages, Edit | [ci-and-deploy.md](ci-and-deploy.md) |
| A deploy failed after its release was pushed, and later pushes deployed nothing | Only a run that makes a release deploys | Rerun the failed run: a rerun deploys | [ci-and-deploy.md](ci-and-deploy.md) |
| Production deploys stopped for days (lembrar) | A check of data outside the repository ran inside the deploy job and failed | The deploy job checks only what the repository holds | [ci-and-deploy.md](ci-and-deploy.md) |
| A waiting production run was canceled (lembrar) | Three pushes within minutes: GitHub drops a waiting run when a newer one queues in the same group | The release is worked out from `main` as it is, so a dropped run loses no merge. A run by hand that was dropped is started again | [ci-and-deploy.md](ci-and-deploy.md) |
| Eleven CI runs failed, all at the format check (xcats) | Biome also formats Markdown, and docs were committed unformatted | Run `pnpm format` before you commit; the release script formats what it writes | [ci-and-deploy.md](ci-and-deploy.md); [code-style.md](code-style.md) |
| Trap: unknown paths show a 404 page on the deployed site | A `404.html` in the output turns off Pages' fallback to `index.html` | The deploy stops if `dist/client/404.html` exists | [ci-and-deploy.md](ci-and-deploy.md), rule 10 |
| The site would have been deployed from the wrong folder after the move to TanStack Start | The build writes `dist/client` and `dist/server` | Deploy `dist/client` | [ci-and-deploy.md](ci-and-deploy.md), rule 10 |
| A file is served with two `Cache-Control` values (lembrar) | Pages joins the values of every header rule that matches | Header rules whose paths do not overlap | [ci-and-deploy.md](ci-and-deploy.md), rule 12 |
| Trap, seen in the local emulator only: a chunk that is gone after a deploy is answered with the app's page, status 200, cacheable for a year | The fallback to `index.html` answers a missing file under `/assets/`, and the header rule for `/assets/*` matches by the path that was asked for. Whether production Pages does the same is not known | Every chunk the running version needs is in its precache; a lazy chunk left out of it handles a failed `import()`. Check the real host on the first deploy with the `curl` line in the guide | [ci-and-deploy.md](ci-and-deploy.md), "The headers"; [pwa.md](pwa.md) |
| The release commit on `main` has no CI run, so its check mark is missing | It is pushed with the workflow's own token, and such a push starts no workflow. That is also why it starts no second deploy | Nothing to fix: the commit changes only the version, `public/releases.json`, `CHANGELOG.md` and the notes files, and the deploy job builds it before it uploads | [ci-and-deploy.md](ci-and-deploy.md), "`deploy.yml`, line by line"; [releases-and-changelogs.md](releases-and-changelogs.md) |
| Two branches that each added a dependency conflict in the lockfile (lembrar) | Parallel branches | Take `main`'s `pnpm-lock.yaml`, then run `pnpm install` | [ci-and-deploy.md](ci-and-deploy.md) |

## Installs, pnpm and the scaffold

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| `pnpm add` or `pnpm install` stops with `ERR_PNPM_IGNORED_BUILDS` ("Ignored build scripts: workerd"), also under `--frozen-lockfile` | A dependency has an install script and no decision. Seen with `workerd` (from `wrangler`) and `@swc/core` (from `i18next-cli`) | Decide that one package: `pnpm approve-builds <pkg>` for a yes, `pnpm approve-builds '!<pkg>'` for a no when it works without its script. Never allow all | [stack.md](stack.md), "pnpm 12: three rules that stop a scaffold" |
| `pnpm add` installs an older version than `npm view` shows, or refuses a version as too new | pnpm does not install a version less than a day old | Take the version it allows. Do not turn the rule off | [stack.md](stack.md), "pnpm 12: three rules that stop a scaffold" |
| Every install ends with "Agent skills awaiting approval" | Three packages ship agent skills, and pnpm wants a decision | `pnpm approve '!<pkg>'` for each; read the skills in `node_modules` | [stack.md](stack.md), "pnpm 12: three rules that stop a scaffold" |
| Trap: a new app starts on old versions of everything | `reference/package.json` or the lockfile was copied, or the app was started from a copy of `reference/` | The project and every version come from today's scaffold. Files are taken one pattern at a time, as each guide's table marks them | [start-a-new-app.md](start-a-new-app.md), "The one rule" |
| Trap: the scaffold makes a Next.js project | `-d` means the default template and base | Never `-d`: name the template, base and preset | [start-a-new-app.md](start-a-new-app.md), step 1 |
| `src/lib/utils.ts` keeps coming back after it was deleted | `components.json` still pointed at it, so `shadcn add` wrote it again | `"utils": "cn"` in `components.json` | [code-style.md](code-style.md) |
| `tsc` rejects `baseUrl`, or cannot find Node's types, after moving to TypeScript 7 | TypeScript 7 removed `baseUrl` and loads no `@types` package by itself | `paths` without `baseUrl`; `"types": ["vite/client", "node"]` | [stack.md](stack.md), "TypeScript" |
| `toSorted` and `with` do not type-check | `lib` was ES2022 | `lib` is ES2023 | [code-style.md](code-style.md) |
| `pnpm test` fails in a new project before any test exists | `vitest run` exits 1 when it finds no test file | Add Vitest with the first tests | [start-a-new-app.md](start-a-new-app.md), step 5 |

## Performance

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| Performance warnings that were only noise: a branch compared with itself came out 85 ms slower | Other worktrees ran builds, tests or a second measuring run on the same machine | The lock is inside the script, for the whole machine | [performance.md](performance.md), rule 3 |
| A warning that was gone on the next run | Noise | A warning must repeat in a second batch; once is `inconclusive` | [performance.md](performance.md), rule 5 |
| Slow-frame warnings on short steps, run after run, on the same code | In a short step one frame weighs more than the threshold | Slow frames are judged only in a step of 34 frames or more | [performance.md](performance.md), rule 6 |
| A real slowdown, the same in every rerun, was reported and never picked up | A warning is advice, and it was one line in a long report | Report a warning where it is seen; the owner decides | [performance.md](performance.md), rule 1 |
| The journeys broke when unrelated UI changed | They find controls by English names, and the first-visit page stood in front | `en-US`, and the "started" key in the fixture | [performance.md](performance.md) |
| Dragging dropped to 7 or 8 frames a second on an iPhone and was smooth in Chromium | Animations running under a full-screen `backdrop-filter` blur; a CSS variable written every frame that a `box-shadow` depended on; `filter: drop-shadow` on moving elements | No blur over moving content; move with `transform` only; pause what is covered | [performance.md](performance.md), rules 12 to 15; [mobile-and-ios.md](mobile-and-ios.md) |
| The gate is green and the phone is slow | The gate drives Chromium on a desktop, and Chromium hid the causes above | Compare runs only within one machine, and try what matters on a real device | [performance.md](performance.md), rule 10 |
| The app froze on an iPhone and had to be killed | A full-screen state waited forever on a worker or a chunk, with no way out | A wait has a limit and a way out | [performance.md](performance.md), rules 18 and 19; [screens.md](screens.md), rule 6 |
| A cold launch took 11 seconds once the save grew | 5,000 items, each mounted at once | A list that can grow is capped or virtualized, and is tried with a large save in the first week | [performance.md](performance.md), rules 16 and 20 |
| The build prints "Some chunks are larger than … kB after minification" | Something new is in the first bundle, or the limit was never set: Vite's own is 500 kB, and the reference's stood at 700 with a comment that gave an older size | No warning in the build. Find what got in, make a lazy chunk of what the first screen does not need (never the update sheet or the error screen), then set `chunkSizeWarningLimit` just above the real size | [performance.md](performance.md), rule 22 and "The first bundle, and what is in it" |
| An immutable rewrite of a hot loop ran 25% slower | The style rule was applied where speed mattered | A measured exception: the plain loop, with a suppression that says why | [code-style.md](code-style.md) |

## Code style and lint

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| One pull request changed 366 files and fixed about 2,900 violations (xcats PR #35) | The rules arrived after the app was built | Lint from the first commit | [code-style.md](code-style.md) |
| That cleanup made every open pull request conflict | It renamed and reformatted files while other branches were open | The formatter is on before there is anything to reformat. A sweep lands when nothing else is open | [code-style.md](code-style.md) |
| `pnpm format` touches files the task did not change | Files on `main` were already off-format | `format:check` in CI from the first commit. If the format changes more than you touched, stop and report it | [code-style.md](code-style.md) |
| One unformatted Markdown file on `main` failed the format check of every pull request | Biome formats Markdown too | The same | [code-style.md](code-style.md) |
| Thirty lint warnings that everyone ignored | Warnings were left standing on `main` | Zero warnings. Fix the cause, or suppress the line with a reason | [code-style.md](code-style.md) |
| The file name rule fails on route files | `__root.tsx` and `$param` names are the router's | The override for `src/routes/**`; no catch-all `$.tsx` route | [code-style.md](code-style.md) |
| A style rule written only in `AGENTS.md` was not followed (lembrar) | Nothing checked it | What a linter can check goes in the linter | [code-style.md](code-style.md) |
| Imports out of order were merged with every check green | Sorting imports was turned on in `biome.json`, but only `biome check` applies it: `biome lint` and `biome format` never look | `format` and `format:check` run `biome check` with the linter off, so they sort and check imports too | [code-style.md](code-style.md) |

## Working with the owner

| Symptom | Root cause | The rule that prevents it | Guide |
| --- | --- | --- | --- |
| A fix that guessed: the first fix for the iPhone gap changed layout, and the cause was a meta tag | No diagnosis | After one failed fix, diagnose first, and say how you will know it worked | [working-with-the-owner.md](working-with-the-owner.md) |
| Work that was done but not in the app: a finished branch with no pull request, uncommitted changes | The work was never handed over | Finished work is a pull request that can be merged, and the report says where the work is | [working-with-the-owner.md](working-with-the-owner.md), "When you finish" |
| The agent worked in the owner's checkout, and they had to ask for a branch | The default was not followed | A change goes through a worktree, a branch and a pull request | [working-with-the-owner.md](working-with-the-owner.md), "Before you start" |
| A question went unanswered and the work stopped | It had no recommendation and no default | Every question carries a recommendation and what you will do if you hear nothing | [working-with-the-owner.md](working-with-the-owner.md), "Questions" |
| Another thread's tests were killed; another agent's logs were overwritten | `pkill` by name; a fixed file name in `/tmp`; an assumed port | Stop only what you started, keep scratch files in a folder of your own, check the port | [working-with-the-owner.md](working-with-the-owner.md), "Many agents, one machine" |

## Where it came from

- The "What broke before" section of each guide in this folder. When you add a row there, add it
  here ([maintaining.md](maintaining.md)).
- xcats: the pull requests named in the rows, its chat logs of December 2026, and `gh run list`
  for the failed deploys.
- lembrar: its code, its chat logs and its workflow history.
- The pnpm rows and the scaffold rows: runs in an empty folder on 29 and 30 December 2026.

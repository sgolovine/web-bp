# State and storage

Paths in this guide are under `reference/` unless they start with `docs/`.

## What it is and when you need it

Where each piece of state lives (the URL, the device's storage, or a component) and the pattern for
saving on the device: keys, loaders, store functions, versions, and what happens when storage is
blocked, full or evicted.

The apps have no server. Everything the user makes or chooses is saved in `localStorage`, on that
device only. There is no account, no sync and no backup, so the code that reads and writes a save is
all that stands between the user and losing it.

Read it when you:

- add something the user creates, collects or chooses;
- add a setting, a sort order, a filter or a draft;
- change the shape of a save, or remove a feature that had one;
- see a blank page in a private window, a setting that does not stick, or data that is gone.

Search params have their own section in [app-shell.md](app-shell.md): the validator, redirects for
renamed params, and how to write them. This guide only says what belongs in the URL. Appearance
(mode and theme) is saved through the UI SDK and is covered in
[styling-and-themes.md](styling-and-themes.md).

## The rules

### Where a piece of state lives

Decide by who expects it back.

| Lives in | What | The test | In the reference |
| --- | --- | --- | --- |
| The URL: the path, and validated search params | Which screen, and its view state: sort, filter, the open item | A link, Back or a reload should show the same thing | `/items/$itemId`; `?sort=` and `?show=` on `/items` |
| `localStorage`, through `src/store/` | What the user made or chose | It should still be there tomorrow | Items, settings, the closed install hint |
| The component | State of an action in progress | Leaving the screen may throw it away | The draft of a new item |

- **View state goes in the URL, not in component state and not in storage.** The owner asked for
  search params by name when they approved xcats' routing plan, after an audit found that a list
  lost its filter, sort and scroll position whenever the user left it. A filter kept in `useState`
  is gone after a reload; one kept in storage follows the user to places they did not ask for it.
- **A default stays out of the URL**, and a bad value falls back to the default. Links stay short,
  and a link from an old version can't crash a screen.
- **A draft stays in the component.** A full-screen task asks before it throws one away (see
  [screens.md](screens.md)); that is its protection. Saving drafts across visits is a feature to ask
  the owner about, not a default.

### Who owns a save

- **One owner in the UI.** `App` (`src/ui/app.tsx`) loads each save once into `useState` and holds
  the actions that change it. Routes read both with `useApp()` (`src/ui/use-app.ts`). A screen never
  reads `localStorage` itself: two readers of one key show two different truths after the first
  change.
- **The owner sits in the layout route**, so the state survives moving between sections.
- **No state library.** `useState` and one context carry a small app. Add a library when a measured
  problem asks for one, not before: the owner removes structure that only one thing uses.
- **`src/store/` knows nothing about React or about words.** It imports no React and no i18next. It
  returns data (an id, a number, a list); `src/ui/` turns it into screens and sentences. So every
  store function is tested without rendering anything.

### The storage pattern

- **Every key is in one file, named `<app>:<thing>:v<N>`** (`src/store/const/storage-keys.ts`). The
  prefix tells the app's keys from any other on the same origin and lets one function ask "has this
  browser used the app?". The version lets a new shape take a new key. One file, because changing a
  key by accident loses every user's save.
- **A loader takes whatever is there and never throws.** It reads the value as `unknown`, checks
  each field, keeps what is valid and takes the default for the rest. A save can be cut short,
  edited by hand, or written by an older or newer version. A loader that throws blanks the app at
  every launch, and the user has no way to fix it.
- **The default is the safe value.** A confirmation is off only when the save says exactly `false`;
  the dev tools are on only when it says exactly `true`. So with a missing or damaged save the
  confirmation still asks and the dev tools stay off. A new setting needs no migration: old saves
  get its default.
- **A write never throws, and a failed one is told to the user once.** Storage can be full, or
  blocked in a private window. `writeJson` (`src/store/util/storage.ts`) catches, and the app goes
  on with what it holds in memory. One toast then says, in plain words, that the change was not
  saved. A user who is not told finds the loss at the next launch, with no way to know why. The
  same toast comes at the first save in a browser that blocks storage altogether: there the app
  runs on a storage in memory, the write works, and it is gone when the page closes.
- **A store function takes the current save, saves the next one and returns it**:
  `setConfirm(settings, id, on): Settings`. The caller puts the result in state. No module keeps a
  copy, so React state is the only truth while the app runs.
- **Call a store function from an event handler, never inside a state updater.** React may run an
  updater twice, and a store function writes.
- **After a wait, act on the state the app holds then.** An action that finishes after a promise or
  a timer must not use the save from the render that started it: something may have changed
  meanwhile. It must not read storage in its place either. After a save that failed, storage is
  older than what the app holds, and the action would throw those changes away; the language
  switch did that at first (`setLanguage(loadSettings(), choice)`). What it does now: the async
  function only puts the result in state, and an effect then calls the save of the render that is
  current, through `useEffectEvent` (`src/ui/use-language-switch.ts`, and the callback `App` passes
  it in `src/ui/app.tsx`).
- **Never mutate a save.** Build the next one (`{ ...settings, devTools: on }`, `map`, `filter`).
  React compares by identity, and the lint rules forbid assignment anyway (see
  [code-style.md](code-style.md)).
- **A new shape gets a new version and a loader that reads the old one.** Never change what a key
  means in place. See "Change a save's shape" below.
- **Cap every list that grows** (`MAX_ITEMS`, `MAX_NAME_LENGTH` in `src/store/const/items.ts`).
  `localStorage` holds about 5 MB for the whole site, and one failed write is one lost change.
  Enforce the cap on save and again on load.
- **Time, ids and chance are parameters with real defaults**: `addItem(items, draft, id =
  crypto.randomUUID(), now = new Date())`. A test passes fixed values and needs no mock.
- **Nothing saves a key before the user starts.** The first-visit page shows while storage has no
  key with the app's prefix (`hasStarted` in `src/store/started.ts`). So nothing on that page, and
  nothing that runs at launch, may write one: not a default setting, not a "last opened" time.
- **Ask the browser to keep the data after the first action worth keeping, not at launch.**
  `requestPersistentStorage()` runs once per page session, after the first item is added. Browsers
  grant the request more readily to a site that was used, and one of them asks the user, which is
  rude before they have done anything.

## How it works

### A save, end to end

`src/store/settings.ts` is the model; its header says so.

```
App mounts            useState(loadSettings)            read once, repaired, never throws
user flips a switch   setSettings(setConfirm(settings, id, on))
                        → saveSettings(next) → writeJson(SETTINGS_KEY, next)
                        → returns next                   React state and storage now agree
```

- `readJson(key)` returns the parsed value, `null` when nothing is saved, `undefined` when it does
  not parse. It never throws.
- `writeJson(key, value)` returns nothing. When the browser refuses the write it calls whoever
  listens through `onSaveFailed` (see "A save that fails" below).
- `loadSettings()` builds a full `Settings` from the default and whatever passed its checks
  (`isRecord` and `isDate` in `src/store/util/guards.ts` are the two guards).
- `loadItems()` shows the same for a list: it drops an entry that can't be repaired (no id or no
  name), repairs the rest field by field, drops a second entry with a used id, and cuts the list at
  `MAX_ITEMS`.
- A plain flag needs none of this: `src/store/install-hint.ts` saves the string `'1'` inside its own
  `try`.

One consequence to keep in mind: **the loader does not write, but the next action saves what was
loaded.** Whatever the loader dropped is then gone for good. So drop only what can't be used at all,
and repair the rest.

### When storage is blocked

With cookies turned off for the site, even reading `window.localStorage` throws.
`ensureStorage(window)` (`src/store/util/ensure-storage.ts`) then defines an in-memory
`localStorage`, so the app works until the page closes. The root route calls it in the body of
its module, in the browser only. It is the first of the three gates in
[app-shell.md](app-shell.md).

- **It runs before anything renders, not before every file loads.** A module's imports load
  before its own body runs, so the files the root route imports have loaded by then. One of them
  reads a save as it loads: the language gate calls `loadSettings()`. That is safe only because
  the read goes through `readJson`, which catches, and gives the defaults that the empty storage
  in memory would give too. A read of `localStorage` at module load that is not behind `readJson`
  or a `try` of its own blanks the app in such a browser.
- **The user is told.** The storage in memory carries a mark, `writeJson` sees it, and the first
  save raises the one toast of "A save that fails". Without it the app looked as if it saved, and
  everything was gone at the next launch. Seen in Chromium with `localStorage` made to throw: the
  first-visit page, Start, a new item, and the toast.
- **The first-visit page comes back at every launch there.** No key outlives the page.

### Keeping the data

Browsers treat a site's data as "best effort" and may delete it when the device runs low on space.
Safari on iOS may also delete it after seven days in which the site was not used; an app installed
to the Home Screen has its own storage and is in practice exempt. Two things answer this:

- `requestPersistentStorage()` (`src/store/util/persist.ts`) calls `navigator.storage.persist()`
  once per page session, skips the call when the data is already persistent, and never throws.
- The install hint and the first-visit page tell iPhone users to install the app. See
  [mobile-and-ios.md](mobile-and-ios.md) and [pwa.md](pwa.md).

Safari and the installed app have separate storage on an iPhone. A user who starts in Safari and
then installs begins with an empty app. That is why the first-visit page asks iPhone users to
install first.

### Change a save's shape

Two version numbers exist, for two kinds of change.

- **The object carries `v`** (`{ v: 1, items }`, `Settings.v`). When a shape changes in a way the
  loader can convert, keep the key, read the old `v`, convert each entry as it loads, and save the
  new `v` from then on. xcats did this for one of its lists with no separate migration step.
- **The key carries `:v<N>`.** When the shape changes more than a loader can absorb entry by entry,
  or the meaning of the key changes, add a new key (`starter:items:v2`). The new loader reads the
  new key and, when nothing is there, reads the old key and converts what it can. If nothing can be
  converted, the old key is simply never read again; xcats did that once, early.

Why a new key and not a rewrite in place: an old copy of the app may still be running, in another
tab or on a phone that has not taken the update yet. Old code that meets a new shape under its own
key drops what it can't read and then saves, which destroys the new data. Under a new key the old
code never sees it. (This reason is the writer's reading of the pattern, not a recorded incident.)

Smaller changes need neither:

- **A new field:** give it a safe default in the loader. Old saves get the default.
- **A removed field or feature:** stop reading it. The loader builds the next save from known fields
  only, so the old field falls away at the next write. Keep the key's constant until no loader needs
  it.
- **A renamed key:** do not rename. `storage-keys.ts` says why in its first line.

Every shape change comes with a test that loads a save in the old shape.

### A save that fails

```
setItem throws        writeJson catches → calls the listeners of onSaveFailed
                      the store function still returns the next value → the screen shows it
useSaveFailed (App)   toast.error(t('common.saveFailed'), …), then stops listening
```

- **The report is in `writeJson`, not in each store.** A store added later then cannot forget it.
  The stores still know nothing of the screen: `onSaveFailed(listener)` is a plain list of
  functions in `src/store/util/storage.ts`, and it returns the function that stops listening.
- **`useSaveFailed` (`src/ui/use-save-failed.ts`) says it once for each time the app is open.**
  `App` calls it. After the first toast it stops listening: a storage that is full stays full, and
  a toast at every tap would be noise. The toast has no time limit (`duration:
  Number.POSITIVE_INFINITY`), because nothing says it a second time; the user closes it.
- **The app keeps working.** The change is in React state and on screen. Every save writes the
  whole object or the whole list, so the next save that works also saves what the failed one
  held. `src/store/__tests__/storage.test.ts` holds this.
- **What it does not cover.** Mode and theme are written by the UI SDK's own stores
  (`src/store/appearance.ts`). Four small marks have a `try` of their own: `markStarted`,
  `closeInstallHint`, and `saveSnooze` and `saveLastVersion` in `src/update/`. A failed write of
  any of these says nothing, because the cost is only that something shows once more: the default
  theme, the first-visit page, the install hint, an update put off, or the news of a version.

Checked in Chromium by making `localStorage.setItem` throw: one toast for the first failed save,
none for the next ones, the switch and a new item still shown, and the full list in storage after
the first save that worked.

### Add a save

1. Add the key to `src/store/const/storage-keys.ts` with the app's prefix and `:v1`.
   `src/store/__tests__/started.test.ts` fails if a `_KEY` lacks either. The case is there
   because `hasStarted` is what counts on the prefix, and in a new app that file comes with the
   first-visit page, in step 10. Before then, check a new key by eye, or keep that one case in a
   test file of its own until `started.test.ts` arrives.
2. Put the type in `src/store/types/`, the defaults and caps in `src/store/const/`.
3. Write `src/store/<thing>.ts` after `settings.ts` (an object) or `items.ts` (a list): a loader, a
   private `save<Thing>` that calls `writeJson`, and one exported function per change.
4. Test it in `src/store/__tests__/`: nothing saved, a malformed save (`'{'`, `'[]'`, `'3'`, wrong
   field types), blocked storage, and each change followed by a load.
5. Load it in `App` with `useState(load<Thing>)`, add the actions to `AppState`
   (`src/ui/types/app.ts`), and read it in screens with `useApp()`.

### Tests

Vitest runs the stores in Node, without a browser's `localStorage`.
`src/store/__tests__/util/memory-storage.ts` provides one: `installMemoryStorage(saved?)` for a
working storage whose `setItem` is a `vi.fn`, and `installBlockedStorage()` for one that throws on
every use. Both use `vi.stubGlobal`; undo it with `vi.unstubAllGlobals()` in `afterEach`.

### What is load-bearing

| Detail | Why it must stay |
| --- | --- |
| The shared key prefix (`KEY_PREFIX`) | First-visit detection counts keys that start with it. A key without it is invisible to that check. |
| No write before the user starts | Any key with the prefix ends the first-visit page for good. |
| `ensureStorage` runs before any loader, in the browser only | A loader that runs first throws where storage is blocked. In Node (the prerender) there is no `window`. |
| Loaders and `writeJson` never throw | A loader runs while `App` renders. A throw there takes the whole app off the screen, at every launch. |
| The failed-save report sits inside `writeJson` | A store that calls `writeJson` cannot skip it. Moved into the stores, the next store forgets it. |
| `useSaveFailed` stops listening after its first toast | With full storage every save fails. Without the stop, every tap raises the toast again. |
| Store functions are called from handlers | An updater may run twice; the second run would write again, or write a different id and time. |
| The lazy `useState(loadSettings)` form | It reads storage once, on mount. `useState(loadSettings())` would read on every render. |
| `requestPersistentStorage` after an action, once | See the rule above. |

Free to change: the saves themselves, their fields and caps, how many store modules there are, and
whether a growing app moves the owner from `useState` to something else.

### What the pattern does not do

Know these before you rely on it:

- **Two tabs do not sync.** Each tab holds its own copy in React state, and the last write wins. For
  an app used as one installed window this has not mattered. If your app will be open in two tabs,
  listen for the window's `storage` event in `App` and load the save again. lembrar's stores did
  this; the reference does not.
- **A failed write is not retried.** The user is told once (see "A save that fails"), and the
  change is saved only if a later save works before the app closes. There is no queue and no
  second try on a timer.
- **No export and no sync.** The owner accepted per-device data. Do not add a backend to fix it; ask
  first.
- **`localStorage` is for small data.** Images, audio or thousands of records belong in IndexedDB or
  the Cache API. xcats kept image thumbnails in IndexedDB for this reason.

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| File | Take it | What it holds |
| --- | --- | --- |
| `src/store/const/storage-keys.ts` | Changed: the prefix, and the keys of your saves | Every key and the prefix |
| `src/store/util/storage.ts` | As it is | `readJson`, `writeJson`, `onSaveFailed` |
| `src/store/util/guards.ts` | As it is | `isRecord`, `isDate` |
| `src/store/util/ensure-storage.ts` | As it is | The in-memory fallback for blocked storage |
| `src/store/util/persist.ts` | As it is | `requestPersistentStorage` |
| `src/store/settings.ts`, `src/store/types/settings.ts`, `src/store/const/settings.ts` | Changed: the fields and the confirmations your app has | The model store for an object, its shape and defaults |
| `src/store/items.ts`, `src/store/types/items.ts`, `src/store/const/items.ts` | As a model | The model store for a list, with caps |
| `src/store/started.ts` | As it is | `hasStarted`, `markStarted` for the first visit |
| `src/store/install-hint.ts` | As it is | A plain flag |
| `src/store/appearance.ts` | As it is | Mode and theme, saved by the UI SDK under keys from the same file |
| `src/store/__tests__/util/memory-storage.ts` | As it is | The storage for tests |
| `src/store/__tests__/persist.test.ts`, `src/store/__tests__/install-hint.test.ts` | As it is | Tests of files taken as they are |
| `src/store/__tests__/storage.test.ts`, `src/store/__tests__/settings.test.ts`, `src/store/__tests__/started.test.ts`, `src/store/__tests__/ensure-storage.test.ts` | Changed: the names of your saves, the prefix in the sample keys | One test file per store |
| `src/store/__tests__/items.test.ts` | As a model | The tests of a list's store |
| `src/ui/app.tsx` | As a model | The owner: loads the saves, defines the actions |
| `src/ui/use-save-failed.ts` | As it is | The one toast about a save that failed |
| `src/ui/types/app.ts` | As a model | The shared state's type |
| `src/ui/app-context.ts`, `src/ui/use-app.ts` | As it is | Its context and hook |
| `src/ui/util/search.ts`, `src/routes/_app/items.tsx` | As a model | View state in the URL |
| `src/ui/new-item.tsx` | As a model | A draft in component state |

## What broke before

- **A blank page where storage was blocked.** With site data blocked, reading `localStorage` threw
  as the app loaded and nothing rendered (xcats, found in December while building the first-visit
  page). Rule now: `ensureStorage` before anything renders, and a read at module load only
  through `readJson`.
- **A browser that blocks storage saved into memory and said nothing.** Found in a review of the
  reference app: the write to the storage in memory worked, so no toast came, and the user's
  items were gone at the next launch. Rule now: `writeJson` tells the listener there too.
- **A failed write could blank the app or leave every button dead.** xcats called
  `localStorage.setItem` unguarded, in places inside a state updater. Two reviews listed it, and
  only its newer code was guarded. Rule now: every write goes through `writeJson` or its own `try`,
  and store functions run in handlers.
- **A failed write said nothing.** The reference app first shipped `writeJson` returning `false`
  and both stores ignoring it: the change showed on screen and was gone after a reload. Rule now:
  `writeJson` reports the failure itself and the user is told once.
- **A filter, a sort order and a scroll position lost on leaving a screen.** View state lived in
  component state, and the screen unmounted when the user went elsewhere (xcats, before PR #36).
  Rule now: the table at the top of this guide.
- **An old link lost its filter before the redirect could read it.** The validator dropped a renamed
  search param, and it runs before the redirect. Rule now: the validator keeps the old name; see
  [app-shell.md](app-shell.md).
- **A save with no version.** lembrar's saves had no version number. Adding and removing fields
  worked; a field could not change its meaning without losing the old value. Rule now: a version in
  every key and in every saved object from the first commit.
- **Removed features left data behind.** xcats removed whole features more than once. The loaders
  that built the next save from known fields made that safe; that is why the rule is "repair field
  by field" and not "check the whole object against a schema and reject it".

## What to re-check because tools change

- **`navigator.storage.persist()`.** Browsers decide differently: some grant by how much the site is
  used, one asks the user. Read the MDN page for `StorageManager.persist()` and test in the browsers
  you care about before you move the call.
- **Safari's seven-day rule.** It is part of WebKit's tracking prevention and has changed before.
  Search the WebKit blog for the current rule on script-writable storage, and check on a real iPhone
  whether data in Safari and in the installed app survive a week unused. Nobody has measured this
  for these apps.
- **Quota.** About 5 MB per origin for `localStorage` is a rule of thumb, not a promise. If a save
  can come near 1 MB, measure it and move it to IndexedDB.
- **Search param validation.** How the router merges a validator's result over the raw search
  decides why every key must be returned. Read `node_modules/@tanstack/react-router/skills/` for the
  installed version; [app-shell.md](app-shell.md) has the detail.
- **The UI SDK's storage helpers** (`createLocalStorage`) are before 1.0. See the re-check list in
  [styling-and-themes.md](styling-and-themes.md).
- **Node's own `localStorage`.** Node has been adding one (behind a flag in Node 24). Run `node -e
  "console.log(typeof localStorage)"` with the project's Node. If it prints `object`, code that asks
  `typeof localStorage` during the prerender or in a test no longer gets `undefined`; the
  reference's guards ask `typeof window`, which stays safe.
- **Vitest.** `vi.stubGlobal` and `vi.unstubAllGlobals` are the API the storage tests use. Vitest 5
  turned `clearMocks` on by default and fails a test with an un-awaited assertion promise; read its
  migration guide when you upgrade.

## Where it came from

- The storage pattern is xcats' final state: versioned keys in one file, loaders that repair, store
  functions that return the next save, `ensureStorage`, time and ids as parameters. xcats is the
  newer app and had the larger save.
- lembrar's stores were external stores read with `useSyncExternalStore`, with a module cache, a
  `storage` listener for other tabs, keys named `lembrar.<thing>` and no version. The reference does
  not use that form.
- From lembrar come `navigator.storage.persist()` after the first meaningful action, the cap on a
  growing list, and "no Save button": each control writes on change.
- Stricter than either source: every write is guarded in the reference. xcats guarded only its newer
  code.
- "View state in the URL" and "old links keep working" are the owner's rules from xcats (PR #77 for
  the renamed param).

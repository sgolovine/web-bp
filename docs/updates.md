# Updates

## What it is and when you need it

The app is a static site that a service worker keeps on the device. After a deploy, every user
still runs the copy they have, until the app finds the new version, downloads it, and the user
lets it in. This guide is that chain: finding a new version, offering it in a sheet that shows the
new version, the user's version and what changed, applying it without throwing work away, saying
what changed when a version went in by itself, and the "Check for updates" row.

Read this when you add update notices to an app, when you change the service worker, `src/pwa.ts`,
`src/update/`, the update sheet or anything mounted at the root, and when a user says they never
get the new version. For that last case go straight to "Debug: the update never shows".

It rests on two other guides. `pwa.md` is the service worker build and what it caches.
`releases-and-changelogs.md` is where the version number and the user notes come from. The sheet
is built like the app's other sheets (`sheets-and-dialogs.md`).

This was the hardest part of either app to get right. xcats took four rounds of fixes in two
weeks, each after the owner reported that updates did not arrive or said too little. Every rule
below is the fix for one of those reports. Do not simplify one away because it looks like too much
for a small app.

**What is proven and what is not.** `pnpm check:updates` runs 13 scenarios in Chromium against the
production build, and passes. They cover finding, offering, putting off and applying an update, the
"was updated" sheet, the first-visit page and offline use. Only unit tests against fakes cover the
five-minute timer, the check on coming online, the retry of a failed check, the two fallbacks of
"Update now" (rule 6), rule 7, and notes that fail to load. Nobody has updated an installed copy of
the reference app on a phone. No round of the work in xcats was tested on an iPhone or in Safari
either: the design rests on reasoning about iOS and on Chromium runs. After the last round the owner
reported no more missed updates, and did not confirm that it works. "What to watch on the first real
update" says what to look for.

Paths in this guide are under `reference/`, the model app. Take its files one pattern at a time,
the way the table under [Reference files](#reference-files) marks each. Never take its
`package.json` or lockfile: a copy carries old versions into your app (see `start-a-new-app.md`).

## The rules

1. **A new version waits for the user.** `skipWaiting` is off in the service worker build, so a
   downloaded worker waits until the user presses "Update now". A worker that takes over by itself
   either reloads the page in the middle of something, or leaves an old page running under a new
   worker.
2. **The app checks for a new version itself:** when it comes back to the foreground, when the
   device comes online, and every five minutes while it is on screen, with a retry 30 seconds
   after a check that failed. A browser looks for a new service worker only when the page
   navigates. An installed app on iOS resumes from memory and does not navigate, so it can go days
   without looking. This was the first report: the owner had to delete and reinstall the app to
   get a new version.
3. **Listen to the browser's own service worker events. Do not use `workbox-window`.** That
   library treats an update found more than a minute after registration as another tab's,
   announces one, and then removes its listener. A second deploy in the same session, and the
   retry of a download that failed, were never announced.
4. **Announce every downloaded version once, and hand the UI a new object for each.** The prompt
   looks again only when that object changes. When every offer passed the same function, the sheet
   never noticed a second version.
5. **Announce an update only when a version is already active.** A worker that finishes installing
   on the first visit is not an update.
6. **"Update now" activates whatever is waiting at that moment, and always ends in a reload.** If
   nothing is waiting (another tab has already activated it) reload at once. If the worker never
   takes the page, reload anyway after five seconds. A button that does nothing is worse than a
   reload that changes nothing.
7. **Reload when the worker changes only after the user pressed "Update now".** With `clientsClaim`
   on, the first visit's worker also takes the page, and a reload nobody asked for must not follow
   from that.
8. **The notes come from the network, never from the cache, and never hold the update back.** The
   running app is the old version, so the next version's notes are not in it. `releases.json` is
   left out of the precache, fetched with `cache: 'no-store'`, and given five seconds. Without it
   the sheet still opens and says a new version is ready.
9. **The sheet opens by itself, at a quiet moment:** the app on screen, nothing open over the
   page, not in a full-screen task, and no touch for two seconds. A sheet mounted at the root is
   inert under an open dialog, and a reload in the middle of a task loses the user's work.
10. **"Later" puts off one version until the next day. A newer version is offered at once.** The
    apps deploy several times a day. A "Later" that held everything back silenced every deploy
    after the first.
11. **Say what changed after a version went in by itself.** A downloaded worker activates once
    every page of the app is closed, so the next launch is already on it, and without this the
    user is never told. Save the last version the user was told about and compare at launch.
12. **Show the version, and give a way to check now.** The Info screen has both. A check the user
    asked for skips the quiet moment and "Later".
13. **Nothing here saves or opens under the first-visit page.** Both sheets mount inside the
    first-visit gate. A saved key would make the browser count as one that has used the app (see
    `pwa.md`).
14. **A merge is deployed only when it makes a release.** Every build differs from the last, so
    every deploy offers every user an update. A docs-only deploy once prompted everyone with
    nothing new. A run by hand and a rerun still deploy without a release, and every user then
    gets the sheet with no notes (see `ci-and-deploy.md`).
15. **Prove it in a real browser against the production build.** Run `pnpm check:updates` after
    any change to these files or to the service worker. Twelve unit tests against a fake passed
    the whole time that updates were broken.
16. **One sheet for every way a user meets a version, and no toast to offer an update.** The owner
    asked for the sheet to replace the toast, with the new version, their version and notes written
    for users. One component draws all three uses so they cannot drift apart. One toast is left: it
    names a version that went in by itself and has no notes to show.

## How it works

### The chain

Each step below must hold for a user to get a new version. The last column is what the user sees
when the step is missing; it is also the order to debug in.

| # | Step | Where it lives | Without it |
| --- | --- | --- | --- |
| 1 | A release was made and deployed. The new `sw.js` differs from the old | `scripts/release/`, `.github/workflows/deploy.yml` | Nothing to find. A merge that does not change the app makes no release and deploys nothing, on purpose |
| 2 | The host serves `/sw.js` and `/releases.json` fresh | `infra/pages/_headers`: `Cache-Control: no-cache` on both | An old worker file or old notes could be reused. Browsers already skip the HTTP cache for the worker file by default; the header keeps that from depending on a default |
| 3 | The app asks the browser to look: `registration.update()` | `scheduleChecks` in `src/pwa.ts` | The installed app keeps its version for days. The user deletes and reinstalls |
| 4 | The browser downloads the new worker, which fetches every file of the new build | Workbox precache in `dist/client/sw.js` | If one file fails, the whole install fails and nothing waits. The next check tries again |
| 5 | The page hears that a worker reached `installed` while another is `active` | `watchUpdates` in `src/pwa.ts` | A version waits and nobody is told. It goes in when the app is next fully closed |
| 6 | The root route stores a new `{ accept }` object | `Root` in `src/routes/__root.tsx` | The first update is offered, a second one in the same session never is |
| 7 | The news of the version already in comes first | `WhatsNew`, `caughtUp` in the root route | Two sheets compete, or the offer of the next version comes before the news of this one |
| 8 | The notes are fetched, or given up on after five seconds | `loadNews` in `src/update/news.ts` | With a cached copy: no notes for the new version. With no time limit: a slow network holds the update back |
| 9 | The prompt waits for a quiet moment and for "Later" to run out | `quietMoment` in `src/update/quiet-moment.ts`, `offerFrom` in `src/update/snooze.ts` | The sheet opens over a dialog and cannot be used, or over a task whose work a reload throws away |
| 10 | The sheet opens: "Update now" or "Later" | `UpdateSheet` in `src/ui/update-sheet.tsx` | |
| 11 | "Update now" saves the version as seen, tells the waiting worker to take over, and reloads when it has | `UpdatePrompt`, and `accept` in `src/pwa.ts` | The button does nothing, or the notes just read come up again after the reload |

Beside the chain there is a second path. If the user closes the app while a version waits, the
browser activates it with no page open. The next launch runs the new version, and `WhatsNew` is
what tells the user (see "After a version went in by itself").

### Finding a new version: `src/pwa.ts`

`registerServiceWorker({ onUpdate, signal })` registers `/sw.js`, calls `onUpdate(accept)` once
for each version that has downloaded, and schedules the checks. It uses no library. It never
throws: a failed registration is logged with `console.warn`.

Load-bearing:

- **It runs only in the production build** (`import.meta.env.PROD`) and where
  `navigator.serviceWorker` exists. The dev server has no service worker, so finding and applying
  a version cannot be seen in `pnpm dev`. The sheet and the Info rows can: see the dev tools
  previews and the stand-in under "The root route owns the state".
- **It registers after the window's `load` event,** so the first download of every file does not
  compete with the page.
- **The `updatefound` listener stays for the life of the page.** Each later deploy fires it again,
  and so does the retry of a download that failed. This is the fix for rule 3.
- **It also looks at `registration.installing` and `registration.waiting` right after
  registering.** A version can have been found before this page listened, or downloaded in an
  earlier session and put off.
- **A worker is announced when its `state` is `installed` and `registration.active` is set.**
  Without the second condition the first visit would offer an "update" to the version it has just
  loaded.
- **A `WeakSet` holds the workers already announced.** The same worker is looked at when the page
  starts, on `updatefound` and on each `statechange`. Without the set a waiting version is offered
  twice.
- **A check is skipped** while the page is hidden, while `registration.installing` is set (a
  download is under way), and while `navigator.onLine` is false. `registration.update()` rejects
  when the server can't be reached; the `catch` sets one retry after `RETRY_MS`.
- **`accept` reads `registration.waiting` when it is called,** not when the offer was made. An
  offer made for one version then activates the newest one.
- **The `controllerchange` listener is added inside `accept`, once,** together with a timer of
  `TAKEOVER_MS`. Whichever comes first reloads the page.

```ts
const CHECK_EVERY_MS = 5 * 60 * 1000;
const RETRY_MS = 30 * 1000;
const TAKEOVER_MS = 5000;
```

Free to change: the three numbers. The first was 30 minutes in xcats, and that was too slow: a
deploy takes about a minute, so an app opened right after a push found nothing and did not look
again for half an hour. The worker file is a few kilobytes, so a check every five minutes costs
little.

The function takes `isProd`, `nav`, `doc`, `win`, `loaded` and `reload` as options with real
defaults, so that `src/__tests__/pwa.test.ts` can drive it without a browser. That is the accepted
form for a browser object a test must replace, and for nothing else; see "Tests" in `code-style.md`.

### What the service worker does

The worker is written by Workbox with the options in `scripts/build-sw/const.ts` (see `pwa.md`).
Two of them are part of this chain:

```ts
clientsClaim: true,
// skipWaiting is left out, so it is off
```

- **With `skipWaiting` off, Workbox writes a message listener into the worker** that calls
  `self.skipWaiting()` when it gets `{ type: 'SKIP_WAITING' }`. That message is the whole protocol
  between the page and the worker. `accept` posts exactly that object to `registration.waiting`. If
  the two stop matching, "Update now" reloads into the same version after five seconds and the
  sheet comes back.
- **`clientsClaim: true`** puts the page of the very first visit under the worker without a
  reload, so the app works offline from then on. Its side effect is rule 7.

When a waiting worker skips waiting it becomes the active one, the open pages get it as their
controller, and each fires `controllerchange`. That event is the signal to reload.

### The root route owns the state

`Root` in `src/routes/__root.tsx` holds three pieces of state and mounts the two sheets.

- `update`: a `PendingUpdate`, which is `{ accept }`. The effect that registers the worker calls
  `setUpdate({ accept })` on every `onUpdate`. **A new object each time, never the same one
  changed:** `UpdatePrompt` lists `update` in its effect's dependencies for no other reason than to
  run again when a newer version arrives.
- `asked`: how many times the user pressed "Check for updates" and a version was ready. The Info
  screen raises it through `OfferUpdateContext` (`src/ui/update-context.ts`).
- `caughtUp`: false until `WhatsNew` has nothing more to tell.

The prompt mounts when there is something to offer and the user is caught up:

```tsx
{offered && caughtUp && <UpdatePrompt update={offered} asked={asked} />}
```

`offered` is `update`, or, when the user asked and the page has no service worker, a stand-in whose
`accept` only reloads the page. That covers the dev server and browsers without service workers.

The registration effect is outside every gate, because it saves nothing. `WhatsNew` and
`UpdatePrompt` are inside the first-visit gate (rule 13). The order of the gates is in
`app-shell.md`.

### The notes

`public/releases.json` is written by the release script: an array of releases, newest first, each
with a version, a date and notes of three kinds (see `releases-and-changelogs.md`). The app reads
it in `src/update/news.ts` and `src/update/util.ts`.

Load-bearing:

- **The file is not in the precache** (`NEVER_PRECACHED` in `scripts/build-sw/const.ts`; the build
  fails if it gets in), **is served `no-cache`, and is fetched with `cache: 'no-store'`.** Any one
  of the three caches would hand the running app a copy from before the deploy.
- **`AbortSignal.timeout(NEWS_TIMEOUT_MS)`,** five seconds. After that the update is offered
  without notes.
- **Every failure gives `null`, and `null` still opens the sheet.** Offline, an error, a timeout,
  or a page in place of the file: the host answers an unknown path with the HTML shell, so a
  missing `releases.json` arrives as HTML with status 200. `releasesIn` checks the shape of every
  entry; one bad entry means no notes at all.
- **Versions are compared as numbers** (`compareVersions`): `0.10.0` is newer than `0.9.0`.
- **Skipped versions are merged** (`newsSince`): a user going from 0.4.2 to 0.6.0 gets the notes
  of every release in between, newest first, under New, Improved and Fixed.
- **The version the app thinks it is** is `APP_VERSION`, put in at build time from `package.json`
  by `define` in `vite.config.ts`. The release commit sets `package.json` and adds the same version
  to `releases.json`, so the two agree.

The sheet always says something. A release without notes says "Small fixes and improvements."
Notes that could not be loaded say "A new version of Starter is ready." The notes are written in
English only, so the list is marked `lang="en"`.

### The quiet moment

`quietMoment(signal, inTask, snoozedUntil)` resolves at the first moment when all of this is true,
looking once a second:

- the page is visible,
- nothing matches `OPEN_LAYERS` in the document,
- `inTask()` is false,
- the user has not touched the app for `QUIET_MS` (two seconds),
- the time is past `snoozedUntil`.

```ts
export const OPEN_LAYERS =
  'dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';
```

Load-bearing:

- **The selector.** A UI SDK dialog is in the browser's top layer and makes the rest of the page
  inert. A sheet mounted at the root would open behind it, visible and dead. Any overlay you add
  with another role must be added here.
- **`inTask` is passed in, and comes from one place.** `useInFullScreenTask` in
  `src/ui/use-full-screen.ts` reads `staticData.fullScreen` from the matched routes. xcats kept a
  list of paths in this file instead, and a second full-screen screen was missing from it within
  an hour of shipping. A route says of itself that it is a full-screen task; nothing else lists
  it.
- **Touches are heard in the capture phase, passively:** `pointerdown`, `pointerup`, `keydown`,
  `wheel`, `touchmove`. A component that stops the event still counts as the user being busy.
- **Nothing in the wait may throw, and it uses no API newer than the app's oldest browser.** Both
  callers run it in an effect and do not wait for the result, so an error in here is reported
  nowhere: the sheet stays shut and nobody learns why. The wait once joined two signals with
  `AbortSignal.any`, which Safari has only from 17.4. On an older one it threw. It now ends its
  listeners and its timer through one `AbortController` of its own, which the caller's signal
  aborts. `src/update/__tests__/quiet-moment.test.ts` runs every case with `AbortSignal.any`
  throwing, as it does where it is missing.

The last two parameters, `win` and `doc`, are the page's own `window` and `document`. They are
parameters so that the test can pass its own.

One consequence to know: an element that always matches `OPEN_LAYERS` keeps the sheet away for as
long as it is on screen. A listbox that is part of a page and not a popup would do that. Give such
a screen another role or leave it out of the selector with a more exact one.

### "Later"

Closing the sheet in any way is "Later". `UpdatePrompt` saves `{ version, until }` under
`UPDATE_SNOOZE_KEY`, with `until` the next local midnight (`nextDay`). `offerFrom` then decides:

- no "Later" saved, or the news is of another version: offer now;
- the same version, or the version could not be loaded: wait until `until`.

So one tap puts off one version for the rest of the day, and the next deploy is offered when it
arrives. "Check for updates" ignores it: the prompt skips both the quiet moment and the snooze
while `asked` is ahead of `answered`.

### After a version went in by itself

`WhatsNew` (`src/ui/whats-new.tsx`) runs at every launch, before the prompt.

- On the first launch ever no last version is saved. It saves the current one and says nothing.
- When the saved version is older than `APP_VERSION`, it loads the notes from that version up to
  this one, waits for a quiet moment, and opens the sheet titled "Starter was updated" with one
  button, "Got it". Without notes it shows a toast that names the version.
- It calls `onDone`, and the root route sets `caughtUp`.

Load-bearing:

- **"Update now" saves the new version as seen before it reloads** (`saveLastVersion` in
  `UpdatePrompt`), when the notes had loaded. The user has just read those notes; without the
  save they come up again after the reload. When they had not loaded, nothing is saved, and
  `WhatsNew` shows them after the reload: the user has not read them yet.
- **`WhatsNew` saves the version only after the quiet moment.** An app closed before the sheet
  could open tells it at the next launch.
- **It loads notes up to `APP_VERSION` and not past it.** A newer deploy is the prompt's to offer.
- **It is inside the first-visit gate,** because it saves a key.

### The sheet

`UpdateSheet` (`src/ui/update-sheet.tsx`) is one component for three uses:

| Use | Mounted by | Title | Buttons |
| --- | --- | --- | --- |
| A version is ready | `UpdatePrompt` | "Update ready" | "Update now", "Later" |
| A version went in by itself | `WhatsNew` | "Starter was updated" | "Got it" |
| The user opened this version's notes | `UpdateRows` on Info | "What's new" | "Got it" |

It shows the app icon, the two versions as badges with an arrow, and the notes by kind. It is a
vaul drawer on phones and a UI SDK dialog from `md` up, like the app's other sheets.

Load-bearing:

- **Once "Update now" is pressed, both buttons are disabled and the sheet cannot be closed.** The
  reload is on its way and closing would not stop it.
- **The version badges carry words for a screen reader:** "You have 0.4.2" in the first and "the
  update is 0.6.0" in the second. The arrow alone says nothing to one. No screen reader was run,
  so how the two are read together was not heard.
- **The notes scroll inside the sheet and the buttons stay in view,** with the bottom safe area
  added to the footer on phones.
- **The icon is `/pwa-192x192.png`,** which is precached, so the sheet is whole offline.

Free to change: the look, the icons for the three kinds of note (`src/ui/const/update-sheet.ts`),
the words.

### Info: the version and "Check for updates"

`UpdateRows` (`src/ui/update-rows.tsx`) puts two rows on the Info screen.

- **The Version row** loads this version's notes (`loadNotes`) and opens its own `UpdateSheet`.
- **"Check for updates"** calls `checkForUpdate` (`src/update/check.ts`): it asks the browser to
  look, waits for a download to finish or fail, and answers `ready`, `current` or `failed`. The
  line under the row says which. On `ready` it calls `offerUpdate()`, and the root route's sheet
  opens at once, also for a version put off with "Later".

`ready` needs both `registration.waiting` and `registration.active`, the same test as rule 5.
Where there is no registration (the dev server, some private windows), the check compares
`releases.json` with `APP_VERSION` instead.

This row is also the only tool there is on a phone. An installed iPhone app has no inspector
without a Mac, so "Check for updates" and what it answers is how the owner finds out which step
of the chain is failing. The rows themselves are described in `settings-and-info.md`.

### The browser check: `pnpm check:updates`

`scripts/check-updates/check-updates.ts` proves the chain in headless Chromium. Run `pnpm build`
first. For each scenario it starts a small server (`site.ts`) that serves `dist/client` as the
live version, opens the app, and then puts a "new deploy" live under the open page.

It makes a new version out of the same build (`asVersion` in `util.ts`): it rewrites the built-in
version number, gives the hashed files new names, and changes the revision of `index.html` in
`sw.js`. The browser then sees a different worker with different files, as after a real deploy.

The 13 scenarios, by what they prove:

| Scenario | Rule |
| --- | --- |
| Offers a deploy on resume, installs it, and does not tell it twice | 2, 6, 11 |
| Offers a deploy at a cold launch | 4, and the look at `installing` and `waiting` on registering |
| Offers every later deploy, also after "Later" | 3, 4, 10 |
| "Later" keeps the same version away | 10 |
| Offers a deploy at once when asked, also after "Later" | 12 |
| Offers an update whose first download failed | 3 |
| Tells what changed after an update installed itself, once | 11 |
| Names the version in a toast when it has no notes | 11 |
| Says nothing at the first launch | 5 |
| Saves and opens nothing under the first-visit page, and offers once the app starts | 13 |
| Waits for a full-screen task to end | 9 |
| Waits for an open sheet to close | 9 |
| Opens with the server gone, on every screen | `pwa.md` |

Load-bearing in the check itself:

- **It runs the production build with a real service worker.** A fake cannot show how a browser
  finds, installs and activates a worker, and that is where every bug was.
- **Each scenario has its own server and its own browser context.** Service workers and storage
  belong to an origin, so scenarios on one origin would share them.
- **The browser is opened with `locale: 'en-US'`,** because the script finds buttons and screens
  by their English texts. For the same reason a change to an English text that a scenario reads
  breaks that scenario: the sheet, the Info screen, and one text of every screen in the offline
  scenario.
- **The "started" key is set before the page loads,** or the first-visit page stands where the app
  and its sheets should be.
- **`asVersion` matches the text `url:"index.html",revision:"…"` in Workbox's output.** If a new
  Workbox writes that differently, the "new" worker is identical to the old one, no update is
  found, and scenarios time out with no pointer to the cause. See "What to re-check".

After you change the quiet moment or the precache list, also break it on purpose once: turn the
wait off, or take a file type out of the precache, and see the scenarios that should fail do so.

`src/__tests__/pwa.test.ts` and `src/update/__tests__/` cover the logic with fakes. They are fast
and worth having. They are not evidence that updates work.

The dev tools page opens the sheet in every state without an update (`UPDATE_PREVIEWS` in
`src/ui/const/dev-tools.ts`). Use it to look at the sheet, also in the installed app on a phone.

### Debug: the update never shows

Walk the chain in order. Set `site` to the deployed URL.

1. **Is there a newer version deployed at all?** Compare the newest entry with the version on the
   Info screen.

   ```sh
   curl -s "$site/releases.json" | head -c 300
   ```

   If they match, look at the last run of the Deploy workflow. A run that made no release says "No
   release, so no deploy." That is correct for a merge that did not change the app. A run by hand or
   a rerun is the one case where the versions match and a new worker is still deployed: the sheet
   then opens with "A new version of Starter is ready." and no notes.
2. **Is the worker file new, and served fresh?**

   ```sh
   curl -sI "$site/sw.js" | grep -i cache-control          # no-cache
   curl -s "$site/sw.js" | grep -o 'url:"index.html",revision:"[^"]*"'
   ```

   The revision differs from deploy to deploy. If the header is missing, `_headers` did not reach
   the site root (see `ci-and-deploy.md`).
3. **Does the app look?** On a desktop browser, open the site, then the developer tools, the
   Application panel, Service Workers. Switch to another tab and back: a request for `/sw.js`
   should appear in the Network panel. On a phone, press "Check for updates" on Info and read the
   line under it.
4. **Did the download finish?** The Service Workers panel shows a second worker as "waiting to
   activate". If it shows none after a check, the install failed: one file of the new build could
   not be fetched. Look for failed requests, then check again; the app retries at the next check.
5. **Is the page allowed to announce?** No version is active on a first visit, so nothing is
   announced then. Reload once and try again.
6. **Is the sheet being held back?** These all keep it closed, by design:
   - the first-visit page is showing;
   - something that matches `OPEN_LAYERS` is in the document;
   - the route has `staticData.fullScreen`;
   - the user keeps touching the screen;
   - "Later" was pressed for this version today. The key is `UPDATE_SNOOZE_KEY`
     (`src/store/const/storage-keys.ts`). The prompt reads it once, when it mounts, so delete it
     and reload to test;
   - the "was updated" sheet has not been closed yet.

   "Check for updates" skips the quiet moment and "Later". If the sheet opens from there and not
   by itself, the cause is in this list.
7. **Does "Update now" lead back to the same version?** Then the waiting worker did not take over:
   the page gave up after five seconds and reloaded. Check that the built worker still listens for
   the message:

   ```sh
   grep -c SKIP_WAITING dist/client/sw.js   # 1
   ```

8. **Did a second version in one session go unannounced?** Check that the root route stores a new
   object for each `onUpdate`, and that the prompt's effect depends on it.

Two things that are not bugs in the chain:

- **A fix to the update code does not help the release that ships it.** The copy on the user's
  device is the old code, and the old code is what runs when the fix arrives. Expect one more
  release, or one reinstall, before you judge a fix. The pull requests of the first three rounds
  each said so.
- **`pnpm dev` has no service worker.** It shows the sheet and the Info rows, and nothing of
  finding or applying a version. Build, then run `pnpm check:updates`, or serve `dist/client` as a
  static site.

### What to watch on the first real update

Nobody has done these on a phone. Do them the first time a real app has two releases, in Safari
and in the installed app, and write down what happened:

- [ ] Leave the installed app open in the background, deploy a release, come back to the app.
      Within a few seconds of not touching it, the sheet opens with both versions and the notes.
- [ ] "Update now": the app reloads, Info shows the new version, and no "was updated" sheet
      follows.
- [ ] "Later": the sheet stays away for that version. "Check for updates" on Info opens it at
      once.
- [ ] With a version waiting, close the app fully and open it again: "Starter was updated" shows
      once, with the notes.
- [ ] Open the app right after a deploy finishes: the sheet comes within about five minutes
      without leaving the app.
- [ ] Turn on airplane mode and open the app: it starts, and "Check for updates" says it could not
      check.

If the first one fails on iOS only, the open question is whether an installed app runs the timer
and the `visibilitychange` check the way Chromium does. Use "Check for updates" to find out
whether the version can be found at all.

### What was set aside

| Alternative | Why not |
| --- | --- |
| `workbox-window` | Rule 3. It was in both apps; lembrar still has it. It stops listening after one update in a page that has been open over a minute |
| A toast with a Reload button | The first form in both apps. It said nothing about which version or what changed, and once closed it was gone for the session. The owner asked for the sheet in its place |
| Letting the new version take over by itself (`skipWaiting` on, or `vite-plugin-pwa`'s `autoUpdate`) | Rule 1. It was the starting state in xcats, and the installed app still did not update, because the problem was finding the version, not applying it |
| Unit tests with a fake service worker as the proof | Rule 15 |
| A list of "do not interrupt" paths beside the update code | It missed a screen within an hour. `staticData.fullScreen` on the route is the one source |

### Add it to a new app

The order that keeps each step checkable:

1. The service worker build, with `skipWaiting` off and `clientsClaim` on (`pwa.md`).
2. `src/pwa.ts`, registered from the root route, with `onUpdate` logging to the console. Build,
   serve `dist/client`, change a file, build again, and see the log on resume. In a headless
   browser a resume is a `visibilitychange` event: `resume` in
   `scripts/check-updates/check-updates.ts` shows how to send one.
3. Versions and `releases.json` (`releases-and-changelogs.md`), and `VITE_APP_VERSION`.
4. `src/update/` and the sheet, mounted in the root route inside the first-visit gate. To see
   it: a preview on the dev tools page.
5. `WhatsNew` and the last version seen. To see it: set the key `<prefix>last-version:v1` to an
   older version and reload.
6. The Info rows. To see them: press "Check for updates" on the build.
7. `scripts/check-updates/`, adapted to the app's own screens: its start path (a screen other
   than `/`, so that every launch is a deep link), a full-screen route, a sheet it can open,
   and, in the offline scenario, the table of every route with one text of each and the screens
   that need a save to open.
8. The headers and the deploy rule (`ci-and-deploy.md`).

Steps 4 to 6 meet in one place: in the root route's final form `WhatsNew` tells `UpdatePrompt`
when it may open (`caughtUp`). Write them together and look at each as above.

What comes in with these steps and is not in the table of files below: the `badge` component;
`ActionRow` in `src/ui/rows.tsx` and `useInFullScreenTask` in `src/ui/use-full-screen.ts`, both
added to files of earlier steps; the two keys `update-snooze` and `last-version`; the six
previews on the dev tools page; the `update` text group and the texts of `menu.info`; and the
Updates section of the app's `AGENTS.md`, with `check:updates` in its checks. **Take the texts of
the `update` group word for word,** typographic apostrophe included: the browser check finds its
controls by them. The sheets join the first bundle here, so this is where the build starts to
warn about its size: set `chunkSizeWarningLimit` as [performance.md](performance.md) says under
"The first bundle, and what is in it".

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `src/pwa.ts` | As it is | Registering, the checks, announcing each worker once, `accept` |
| `src/routes/__root.tsx` | Not taken: the scaffold wrote yours | The state, the order of `WhatsNew` and `UpdatePrompt`, where they mount |
| `src/update/const.ts`, `src/update/types.ts` | As it is | The numbers, `OPEN_LAYERS`, `APP_VERSION`, the shapes |
| `src/update/news.ts`, `src/update/util.ts` | As it is | Loading and checking the notes, merging skipped versions, comparing versions |
| `src/update/quiet-moment.ts` | As it is | The wait before a sheet opens by itself |
| `src/update/snooze.ts`, `src/update/last-version.ts` | As it is | "Later" for one version; the last version the user was told about |
| `src/update/check.ts` | As it is | "Check for updates" |
| `src/ui/update-prompt.tsx`, `src/ui/whats-new.tsx` | As it is | The two things that open the sheet by themselves |
| `src/ui/update-sheet.tsx`, `src/ui/const/update-sheet.ts` | As it is | The sheet |
| `src/ui/update-rows.tsx`, `src/ui/update-context.ts` | As it is | The Info rows and how they reach the root route's sheet |
| `src/ui/use-full-screen.ts` | As it is | The one source of "this is a full-screen task" |
| `scripts/build-sw/const.ts` | Changed: with one language, without the language globs | `clientsClaim`, no `skipWaiting`, `NEVER_PRECACHED` |
| `infra/pages/_headers` | As it is | `no-cache` for `/sw.js` and `/releases.json` |
| `scripts/check-updates/check-updates.ts` | Changed: a full-screen route, a sheet it can open, the offline scenario's table of your routes and the screens that need a save | The browser check: the scenarios |
| `scripts/check-updates/const.ts` | Changed: `START_PATH` | Where the check opens the app, the sizes, the waits |
| `scripts/check-updates/site.ts`, `scripts/check-updates/types.ts`, `scripts/check-updates/util.ts`, `scripts/check-updates/__tests__/util.test.ts` | As it is | The test site; making a new version from one build |
| `src/__tests__/pwa.test.ts`, `src/update/__tests__/check.test.ts`, `src/update/__tests__/quiet-moment.test.ts`, `src/update/__tests__/util.test.ts` | As it is | The logic tests, and the names of the cases worth covering |
| `src/ui/const/dev-tools.ts`, `src/ui/dev-tools.tsx` | Changed: your sample data and your tools | The previews of every state of the sheet |

## What broke before

The four rounds, all in xcats:

1. **PR #33.** The app had a service worker that took over by itself and no prompt. The installed
   app did not update. Fix: the app's own checks on resume and on a timer, a waiting worker, and a
   toast with Reload.
2. **PR #80.** Not a failure: the toast said nothing about what changed. Versions and user notes
   were added (PR #79) and the sheet replaced the toast. One real bug was fixed on the way: the
   button did nothing when another tab had already activated the version.
3. **PR #81.** Updates still often did not show. Seven causes were found at once. All are rows
   below; one of them, a notice that was gone for good once closed, the sheet's "Later" had
   already fixed. The browser check was written here and found one more cause before merge.
4. **PR #115.** The owner asked for the Info screen: the version, its notes, a way to check now.

Between rounds 1 and 2 the app moved to TanStack Start (PR #36) and `src/pwa.ts` was rewritten on
`workbox-window`, with twelve unit tests against a fake of it.

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| A deploy never reached the installed app. The owner deleted and reinstalled it | The browser looks for a new worker only on a navigation, and an installed app on iOS resumes from memory | Rule 2: the app calls `registration.update()` on resume, on reconnecting and every five minutes |
| An update found right after a push was missed for half an hour | Checks at launch, on resume and every 30 minutes; a deploy takes about a minute; a failed check was not retried | Rule 2: five minutes, and a retry after 30 seconds |
| The first update in a session was offered, later ones never. A download that failed and then worked was never offered | `workbox-window` treats an update found over a minute after registration as another tab's, announces one and removes its listener | Rule 3: the browser's own `updatefound` and `statechange`; the listener stays |
| A second version downloaded and the sheet did not notice | Every offer passed the same `accept` function, so React saw no change | Rule 4: a new `{ accept }` object for each |
| The app was on the new version at the next launch, with no word | A downloaded worker activates when the app is fully closed | Rule 11: the last version seen, and `WhatsNew` |
| The update button did nothing | Another tab had already activated the worker: nothing was waiting and no event came | Rule 6: no waiting worker means reload now; a five-second fallback |
| A reload nobody asked for on a first visit (a risk, guarded by a test) | With `clientsClaim`, the first install also fires `controllerchange` | Rule 7, and rule 5 |
| Closing the notice was final until the app was restarted | The toast had no second chance | Rule 10: "Later" is saved and runs out |
| One tap on "Later" silenced six deploys in a day | "Later" was a date, not a version | Rule 10: saved with the version; a newer one is offered at once |
| Every user was prompted after a docs-only push | Each build's `index.html` differs, so each deploy is a new worker | Rule 14: deploy only when a release was made |
| The sheet opened over a full-screen task, where a reload would have lost the user's picks | The quiet moment had its own list of paths, and the new screen was not on it | Rule 9: `staticData.fullScreen` is the one source |
| The notes of the new version could not be shown | The running app and its cache are the old version | Rule 8: outside the precache, `no-cache`, `no-store`, five seconds, and never in the way |
| Twelve unit tests passed while updates were broken | They ran against a fake of the library | Rule 15: `pnpm check:updates` on the production build |
| The browser check broke when unrelated UI changed | It finds controls by English names, and the first-visit page stood in front of the app | `locale: 'en-US'`, and the "started" key set before load |
| A fix to the update code seemed not to work | The release that ships a fix arrives through the old code | No rule can prevent it. Wait one more release before judging |
| Found in review of the reference app, before any user met it: in Safari 17.0 to 17.3 the sheet would never open by itself, and after the first version that went in while the app was closed, "Check for updates" would say an update is ready and open nothing | The wait called `AbortSignal.any`, which those versions lack. It threw inside an effect, so `WhatsNew` never finished and the prompt never mounted | "The quiet moment": nothing in the wait throws, no API newer than the oldest browser, and a test that runs without it |

## What to re-check because tools change

Last verified here: `workbox-build` 7.4.1, Playwright 1.66.1, Chromium only, December 2026.

- **What Workbox writes into the worker.** After any Workbox upgrade, build and look:

  ```sh
  grep -c SKIP_WAITING dist/client/sw.js                              # 1
  grep -o 'url:"index.html",revision:"[^"]*"' dist/client/sw.js       # one match
  ```

  The first is the message "Update now" sends. The second is the text `asVersion` in
  `scripts/check-updates/util.ts` rewrites to make a new version. If either prints `0`, fix the
  code that depends on it before you trust a red or green `check:updates`.
- **Whether `workbox-window` still stops listening.** Only if you think of using it again. Read
  how it decides that an update is "external":

  ```sh
  gh api repos/GoogleChrome/workbox/contents/packages/workbox-window/src/Workbox.ts \
    -H "Accept: application/vnd.github.raw" | grep -n -i 'external\|REGISTRATION_TIMEOUT'
  ```

- **The browser APIs in this path, against the oldest Safari you support.** A throw here is
  silent, so check each API before you use one. What the path needs today: `AbortSignal.timeout`
  (`src/update/news.ts`) and `toSorted` (`src/update/util.ts`), both in Safari from 16; and, on a
  phone, the drawer the sheet opens in, whose wrapper needs the Popover API, in Safari from 17
  (`src/components/ui/drawer.tsx`, which has no fallback). So Safari 17 is the oldest this path
  was written for, and nothing in it is newer. A missing `AbortSignal.timeout` would only cost
  the notes: `loadReleases` catches it and the update is offered without them. None of this was
  run on an old Safari; it is read from the compatibility tables.
- **How an installed app on iOS behaves on resume.** Everything here about iOS is reasoning. Run
  "What to watch on the first real update" on a phone after each major iOS version, and after any
  change to `src/pwa.ts`.
- **The Playwright and Chromium versions.** `check:updates` needs the browser that matches the
  installed Playwright: `pnpm exec playwright install chromium`. The browsers are in one cache
  for the user, and an install can remove a build another project runs: `--dry-run` first
  (`stack.md`, "Playwright").
- **The scenarios still find their controls.** They look for "Update now", "Later", "Got it",
  "Check for updates" and the app's own screens by name. After changing an English text, run the
  check.

## Where it came from

- The app's own checks, the waiting worker and the first notice: xcats PR #33.
- The update sheet, the quiet moment, notes from the network: xcats PR #80, on the versions and
  notes of PR #79.
- The browser's own events in place of `workbox-window`, `WhatsNew`, "Later" for one version,
  deploy only on a release, `check:updates`: xcats PR #81.
- The Info rows and `checkForUpdate`: xcats PR #115.
- lembrar has the simple form: `workbox-window` and a toast, with no check on a timer. It is not
  the model.
- New in the reference app: the full-screen test read from `staticData` in place of a path list,
  and the previews "Many notes" and "What's new" in the dev tools.

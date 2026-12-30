# The installable, offline app

## What it is and when you need it

The apps are installed from the browser and work without a network after one visit. Five pieces
make that so: a web manifest with its icons, a service worker that holds a copy of the whole site,
the build step that writes that worker, a way to install on each kind of device, and the
first-visit page that tells a new user to install before they start.

Read this when you start a new app, when the build starts to emit a new kind of file, when you
change the manifest, an icon or the build, and when you see one of these: a blank page offline, a
screen that opens offline only if it was visited before, a font or image missing offline, a build
that fails in `build-sw`, a wrong name or icon on the Home Screen, a first-visit page that never
shows or never goes away.

What happens after a deploy, when the installed copy is old, is in `updates.md`. The head tags that
make the installed app look right on an iPhone are in `mobile-and-ios.md`. How the host serves the
files is in `ci-and-deploy.md`.

**What is proven and what is not.** The build, the precache and offline use were checked in
Chromium: `pnpm check:updates` opens every route with the server stopped, makes an item there and
opens it, and turns the dev tools on and opens their page. The Language screen is only passed
through: the production build offers one language, so that route goes back to the Menu. The same
was done by hand against a local Cloudflare Pages emulator with the real headers. Nobody has
installed the
reference app on an iPhone or an Android phone. Install, the icons on a Home Screen and the
install steps on screen are checked by tests of the files and by reading, not on a device.

Paths in this guide are under `reference/`, the model app. Take its files one pattern at a time,
the way the table under [Reference files](#reference-files) marks each. Never take its
`package.json` or lockfile: a copy carries old versions into your app (see `start-a-new-app.md`).

## The rules

1. **Write the service worker in a script that runs after `vite build`, with `workbox-build`.**
   Do not use `vite-plugin-pwa`. In a TanStack Start build the plugin writes no `sw.js`, and the
   prerendered `index.html` is written after the client build, so only a step that runs after the
   whole build can list the whole site.
2. **Precache the whole site:** the shell, every route's chunk, the fonts, the icons, the
   manifest. There is no caching at runtime. A file that is not in the precache is missing
   offline, and that includes the chunk of every screen the user has not opened yet.
3. **A Workbox warning fails the build.** Workbox leaves a file over 2 MiB out of the precache and
   only warns. That file would be missing offline with a green build.
4. **The build reads the worker it wrote and checks it:** the shell must be in it, and
   `releases.json` and the first-visit page's chunk must not be. A wider glob can then never slip
   one in. The third thing that stays out, an unused language's chunks, is held by a unit test of
   the globs and not by the build.
5. **Three things stay out of the precache:** `releases.json`, the first-visit page's chunk, and
   the chunks of languages the build does not offer. The first must come from the network (see
   `updates.md`). The other two would cost every user a download they never use.
6. **Every navigation gets the shell.** `navigateFallback` is `/index.html`, so a reload or a deep
   link opens offline on any route.
7. **`skipWaiting` is off and `clientsClaim` is on.** A new worker waits for the user, and the
   page of the first visit comes under the worker without a reload. Both are explained in
   `updates.md`.
8. **The manifest is a plain file in `public/`, and a test checks it against the real files.** An
   icon whose real size differs from the size the manifest gives, or a maskable icon with clear
   corners, shows only on a phone, long after the change.
9. **Icons are made once and committed. No icon tool is a dependency.** The owner had one removed
   from lembrar: a tool for a job done once does not stay installed.
10. **The manifest's colors are the default theme's light background.** The install splash is
    drawn before any script runs and cannot follow the theme the user picked. A test ties the two
    together.
11. **Hold the browser's install offer only when it comes during the first visit.** That page
    has an Install button that needs it. A user who is past the page when the app loads keeps
    the browser's own install banner.
12. **Say "install it as an app", never "PWA",** and show the steps for the device in hand. iOS has
    no install prompt to catch, so there the app shows the steps in words.
13. **Tell iPhone users to install before they start.** Safari and the installed app have separate
    storage: what is saved in Safari is not in the installed app.
14. **The first-visit page stands in place of the app, and nothing of the app mounts under it.**
    The app counts a browser as new while it holds no key of the app. Anything that saved under
    the page would end the first visit without the user having seen it.
15. **Check offline on the production build.** The dev server registers no service worker, and a
    service worker needs HTTPS or `localhost`.

## How it works

### The service worker build

`pnpm build` is three steps, and the last writes the worker:

```json
"build": "tsc --noEmit && vite build && tsx scripts/build-sw/build-sw.ts"
```

`scripts/build-sw/build-sw.ts` calls `generateSW` from `workbox-build` with the options in
`scripts/build-sw/const.ts`. Workbox lists the files in `dist/client`, writes `dist/client/sw.js`
with that list, and puts its own runtime beside it as `workbox-<hash>.js`.

```ts
export const SW_OPTIONS: GenerateSWOptions = {
  globDirectory: SITE_DIR,
  globPatterns: ['**/*.{html,js,css,woff2,png,svg,webmanifest}'],
  globIgnores: ['sw.js', 'workbox-*.js', `${FIRST_VISIT_CHUNK}*`, ...unusedLocaleGlobs(/* … */)],
  swDest: `${SITE_DIR}/sw.js`,
  navigateFallback: `/${SHELL}`,
  dontCacheBustURLsMatching: /^assets\//,
  sourcemap: false,
  clientsClaim: true,
};
```

| Option | What it is for | Without it |
| --- | --- | --- |
| `globDirectory: 'dist/client'` | The site as deployed. `dist/server` is never listed and never deployed | |
| `globPatterns` | Every file type the app needs offline | A type that is not listed is missing offline. `json` is left out on purpose: it would take in `releases.json` |
| `globIgnores` | The worker and Workbox's runtime are not part of the app; the rest is rule 5 | Every user downloads the first-visit page and every language |
| `navigateFallback: '/index.html'` | Any navigation the precache has no file for gets the shell | Offline, only `/` opens. A reload on `/items` fails |
| `dontCacheBustURLsMatching: /^assets\//` | Vite's asset names hold a content hash, so they need no revision of their own | It still works; every asset then gets a second hash as its revision, for nothing |
| `clientsClaim: true` | The first visit's page comes under the worker at once | The app is not offline-capable until the second load |
| no `skipWaiting` | A new worker waits for "Update now" | See `updates.md`, rule 1 |
| `sourcemap: false` | No map file for the worker in the site | Free to change |

The script checks four things, and each is load-bearing. The first comes before `generateSW`
runs, the others after it returns:

- **It throws unless `dist/client` holds a file that starts with `FIRST_VISIT_CHUNK`**
  (`assets/landing-`). See "What is cached, and what is not" below for why.
- **It prints every warning and exits with 1 if there was one.** The default limit is 2 MiB a file
  (`maximumFileSizeToCacheInBytes`). If a file really must be that big, raise the limit on purpose
  in `const.ts`; do not drop the check.
- **It reads `sw.js` back and throws unless it holds `url:"index.html"`.** Without the shell in the
  precache no navigation works offline.
- **It throws if `sw.js` names anything in `NEVER_PRECACHED`** (`releases.json` and
  `FIRST_VISIT_CHUNK`).

It ends with one line, which is worth reading after a change. On the day this was written:

```
build-sw: dist/client/sw.js precaches 50 files, 1124.2 KiB
```

That is what every new user downloads on the first visit, in the background, after the page has
loaded. On an update the files whose names changed are fetched again, and so is `index.html` every
time, because its revision differs in every build. A root file such as an icon is fetched again
when its content changed.

Not set, and not needed: `cleanupOutdatedCaches`. It removes caches made by old, incompatible
Workbox versions, and a new app has none. `runtimeCaching` is not set either: the app asks the
network for nothing but `releases.json`.

### What is cached, and what is not

| In the precache | Why |
| --- | --- |
| `index.html`, with a revision hash | The shell for every route |
| `assets/*.js`, `assets/*.css` | The app and every route's chunk, visited or not |
| `assets/*.woff2` | The fonts are served by the app itself (see `styling-and-themes.md`) |
| `*.png`, `favicon.svg`, `manifest.webmanifest` | The icons, also the one the update sheet shows |

| Left out | Why |
| --- | --- |
| `releases.json` | The running app is the old version. The next version's notes can only come from the network |
| `assets/landing-*` | The first-visit page. Whoever is past it never needs it, and if it can't be loaded the app opens in its place |
| `assets/locale-<code>.*.js` for languages the build does not offer | A draft language is in dev builds, and in a build made with `VITE_DRAFT_LANGUAGES=1`, which precaches it too. In any other build its chunk is still built, and would cost every user its download |
| `sw.js`, `workbox-*.js` | The browser keeps the worker itself |

Two of those depend on file names:

- **The first-visit chunk is left out by its name, and the build stops when no file has that
  name.** Vite names a lazy chunk after its module, so `src/ui/landing/landing.tsx` becomes
  `assets/landing-<hash>.js`. The start of that name is one constant, `FIRST_VISIT_CHUNK` in
  `scripts/build-sw/const.ts`, which the glob and `NEVER_PRECACHED` are both made from. Rename the
  file, or import the page statically so that it is no longer a chunk of its own, and the glob
  matches nothing: the page would be precached under another name, for users who never see it.
  The check that `sw.js` does not name the chunk cannot see that, since it looks for the same
  name. So `build-sw.ts` first looks for the file itself and fails with what to change. That
  check was added after a review; before it, a rename left the build green.
- **The language chunks are named on purpose.** `localeChunkName` in
  `scripts/build-sw/locale-chunks.ts` is given to Vite as `chunkFileNames` in `vite.config.ts`, and
  names each translation chunk `assets/locale-<code>.<namespace>-[hash].js`. Without it every
  language's chunk is `ui-[hash].js` and the worker build cannot tell them apart. The dot after the
  code keeps `pt` and `pt-BR` apart: a glob for `pt` would otherwise match both. See `i18n.md`.

When the build starts to emit a new kind of file (an image format, audio, a data file), add it to
`globPatterns` in the same change, build, and check that the count went up. For a JSON data file
add a narrower pattern, not `json`.

Large media does not belong in the precache or in the site at all. lembrar kept its ten thousand
audio clips in a separate store with its own cache, because every user would otherwise download
all of them, and the host limits the number and size of files in a site.

### The manifest

`public/manifest.webmanifest` is written by hand.

| Field | Value | Load-bearing |
| --- | --- | --- |
| `id` | `/` | Yes. It is the identity of the installed app. Without it the identity is derived from `start_url`, and changing that later makes a second app |
| `name`, `short_name` | the app's name | The value is free; a test holds them equal to `APP_NAME` |
| `start_url`, `scope` | `/` | Yes |
| `display` | `standalone` | Yes. No browser bars, and `isInstalledApp()` tests for this display mode |
| `orientation` | `any` | Keep. The apps are used on tablets and desktops too |
| `theme_color`, `background_color` | `#ffffff` | The value must be the default theme's light background (rule 10) |
| `icons` | 192 and 512 with purpose `any`, one 512 `maskable` | Yes. Chrome needs both sizes to offer install |
| `lang`, `description`, `categories` | | Free |

The manifest is linked from `head()` in `src/routes/__root.tsx`, next to the `apple-*` tags. iOS
takes the Home Screen icon from the `apple-touch-icon` link and not from the manifest. Both are
read when the app is installed: after a change, remove the icon from the Home Screen and add it
again (see `mobile-and-ios.md`).

### The icons

Four PNG files and one SVG in `public/`:

| File | Size | What it is |
| --- | --- | --- |
| `pwa-192x192.png`, `pwa-512x512.png` | 192, 512 | A rounded tile on a clear background, for purpose `any` |
| `maskable-512x512.png` | 512 | The tile's color to every edge, the mark at 72% of its size. The platform cuts its own shape out of it, so nothing important may be near the edge |
| `apple-touch-icon.png` | 180 | The tile's color to every edge, the mark at 90%. iOS rounds the corners itself, and paints clear pixels black |
| `favicon.svg` | | The browser tab |

They were made once: each is a screenshot of an inline SVG, taken with Playwright's Chromium at the
icon's size (`page.setContent`, then `page.screenshot`, with `omitBackground` for the two with
clear corners). The script was thrown away and the files are committed. For a new app do the same
with its own mark, or use `pnpm dlx` to run a generator once without adding it to `package.json`.

`src/__tests__/manifest.test.ts` is what replaces the tool. It decodes each PNG itself and checks:

- the names equal `APP_NAME`;
- every icon path starts with `/`, exists, has the real size the manifest gives, and is a PNG;
- there are `any` icons at 192 and 512 and exactly one `maskable`;
- the maskable icon is opaque to every edge, and so is the 180×180 `apple-touch-icon.png`;
- the manifest's two colors are the default theme's light background.

It does not check that the mark stays inside the maskable safe zone. Look at that by eye.

### Installing

There are two worlds, and the app handles each differently.

**Chrome and Edge, on Android and desktop,** fire `beforeinstallprompt` when the app can be
installed. `src/install-prompt.ts` holds that event so that the first-visit page can show an
Install button.

Load-bearing:

- **It listens from the moment the module loads,** and `src/ui/first-visit.tsx` imports it for
  that side effect. The event can fire before the first-visit page's own chunk has loaded.
- **It calls `preventDefault()` and keeps the event only when `isFirstVisit()` is true as the
  event comes.** Holding the event hides the browser's own install banner. A user who is in the
  app has no button of ours, so they must keep the browser's. An offer that was held stays held
  until the page is loaded again: in the page load where the user presses Start, the browser's
  banner does not come back.
- **It imports `isFirstVisit` and takes the window as a parameter.** The window is a browser
  object, so a test passes an `EventTarget` of its own; the first-visit check is a module, so
  the test replaces it with `vi.mock` (`src/__tests__/install-prompt.test.ts`,
  [code-style.md](code-style.md)).
- **The offer can be used once.** After `ask()` the button goes away and the written steps take
  its place, whatever the user answered.
- **It is a store with `subscribe` and `read`,** for React's `useSyncExternalStore`. `appinstalled`
  flips `installed`.

**Safari on iPhone and iPad** has no such event. The app can only say how:

- The first-visit page shows the steps for the device in hand, open, and folds the other devices
  away below (`src/ui/landing/landing-install.tsx`). On iOS it adds one line: install first, then
  start, because what is saved in Safari does not carry over.
- On the Home screen, `InstallHint` (`src/ui/install-hint.tsx`) shows a small tip in Safari on iOS
  only, until the app is installed or the tip is closed. It also says why: the installed app keeps
  what is saved more safely than Safari does.

Which device is in hand is read from the user agent in `src/ui/util/device.ts`. That is the one
place the apps read it, because no API tells which install steps apply. The rules for it, and for
`isInstalledApp()`, are in `mobile-and-ios.md`.

After the first action worth keeping, the app asks the browser to keep its data
(`navigator.storage.persist()`); see `state-and-storage.md`.

### The first-visit page

A browser that has never used the app, and is not the installed app, gets one page in place of the
app, on any URL: what the app is, a Start button, and how to install it. It exists for rule 13.
Before the user has saved anything is the only moment when "install first" costs them nothing.

It is an extra. An app that is not meant to be installed can leave it out, together with
`src/install-prompt.ts`. The in-app hint on Home can stay without it.

```ts
export const isFirstVisit = (): boolean => !hasStarted() && !isInstalledApp();
```

- `hasStarted()` (`src/store/started.ts`) is true when `localStorage` holds any key that starts
  with the app's prefix. So a user from before the page existed counts as started.
- `isInstalledApp()` keeps the page away from the installed app, which on an iPhone has a storage
  of its own and so always looks new.
- Start calls `markStarted()`, which saves `STARTED_KEY`, and the app mounts.

Load-bearing:

- **`FirstVisit` renders the page in place of its children.** The routes, the shell and the two
  update sheets are inside it, so none of them mounts until Start (the gates are in
  `app-shell.md`).
- **Nothing outside the gate saves a key of the app.** The service worker registration saves
  nothing. The appearance preferences are written only when the user picks one. Loaders never
  write. If you add a module that saves when it loads or mounts, and it runs outside the gate, the
  first-visit page silently never shows for anyone. `src/ui/__tests__/first-visit.test.ts` and
  `src/store/__tests__/started.test.ts` hold what counts as started: any key with the app's
  prefix. Neither fails when a module saves under the page. Only one scenario of `check:updates`
  catches that, in the browser, and only for what mounts on the first screen.
- **The page is a lazy chunk** (`lazy(() => import('./landing/landing'))`), so users who are past
  it never download it, and it is left out of the precache.
- **A failed load of that chunk starts the app.** The `import()` has a `catch` that gives a
  component which presses Start by itself. Offline, or after a deploy replaced the file, the user
  gets the app and not a blank page. That Start is saved like any other, so this user never sees
  the page, and with it the advice to install first; on an iPhone the hint on Home is what is
  left to say it.
- **`Suspense` has `fallback={null}`.** Nothing flashes before the page.

Where storage is blocked, `hasStarted()` is false on every visit and the page comes back each
time. That is accepted.

Tests and scripts that drive the app in a browser must set `STARTED_KEY` before the page loads, or
the first-visit page stands where the app should be. Both `scripts/check-updates/` and
`scripts/perf/` do.

### Check it offline

The dev server registers no service worker, so nothing here can be seen in `pnpm dev`. And
`vite preview` is not the host: in a TanStack Start project it starts Start's own server, which
renders each path on the server and answers an unknown path with 404. Serve `dist/client` as files
with a fallback to `index.html`. The reference's `pnpm preview` does that with Wrangler's emulator
of Pages (see `ci-and-deploy.md`, "See it locally the way Pages serves it").

The automatic check:

```sh
pnpm build && pnpm check:updates
```

Its last scenario stops the server, reloads the app, and then opens each route in its list by a
deep link. Two screens need a save to open, so it makes one as a user would: it turns the dev
tools on at the Info screen and opens their page, then adds an item and opens it. It fails if any
request failed other than the two for `/sw.js` and `/releases.json`. A request that the next
navigation cut off (`net::ERR_ABORTED`) does not count: that is a wait in the script that ended
too early, and in a trial port it was reported as two files "not in the precache" that were in it.

Two things to know about it:

- **The list is written by hand.** When you add a route, add its path there, or its chunk is not
  checked. Removing the dev tools chunk from the precache made the scenario fail; a route that is
  not in the list would not.
- **It finds each screen by an English text of that screen,** and the controls by their English
  names. A changed text breaks the scenario, and nothing is wrong with the precache then: correct
  the text in the script. Where a name is on two screens, ask for it with `exact: true`, or the
  wait ends on the screen before.

By hand, the way the host serves it:

```sh
pnpm build
pnpm preview        # http://localhost:4273, until you stop it
```

Open the site, wait for the worker to install (the developer tools, Application, Service Workers),
stop the command, then reload and open a deep link such as `/menu/info`. Every screen must open.
On the Info screen, tap the Version row: it must say "Couldn't load the notes." Tap "Check for
updates": it must say "Couldn't check." Those are the only requests that need the network.

A phone cannot do this against your machine: a service worker needs HTTPS, and `http://localhost`
is the only exception. A phone on your network gets the app with no worker. Install, offline and
updates on a phone need the deployed site.

### What was set aside

| Alternative | Why not |
| --- | --- |
| `vite-plugin-pwa` | It writes no worker in a TanStack Start build. xcats used it before the move to Start and had to replace it in that move. The upstream issues are still open; see "What to re-check" |
| A hand-written service worker | Workbox's precache already does revisions, cleanup and the navigation fallback, and `generateSW` needs no worker source |
| Caching at runtime in place of a full precache | A screen would then work offline only after it was visited online |
| An icon generator as a dependency | Rule 9 |
| A manifest generated from config | Nothing in it changes between builds. A file and a test are simpler |

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `scripts/build-sw/build-sw.ts` | As it is | The build step: `generateSW`, warnings as failures, the checks on the written worker |
| `scripts/build-sw/const.ts` | Changed: with one language, without the language globs | Every Workbox option with its reason, and `NEVER_PRECACHED` |
| `scripts/build-sw/locale-chunks.ts`, `scripts/build-sw/__tests__/locale-chunks.test.ts` | As it is, with a second language | Naming the language chunks so the build can leave some out |
| `vite.config.ts` | Not taken: the scaffold wrote yours | `chunkFileNames`, the SPA shell, `VITE_APP_VERSION` |
| `package.json` | Not taken: pnpm writes yours | The `build` script's three steps |
| `public/manifest.webmanifest` | Changed: the name, the description, the categories | The manifest |
| `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/maskable-512x512.png`, `public/apple-touch-icon.png`, `public/favicon.svg` | As a model | The icons: your mark at these sizes |
| `src/__tests__/manifest.test.ts` | As it is | The test that stands in for an icon tool |
| `src/routes/__root.tsx` | Not taken: the scaffold wrote yours | The manifest and icon links, the `apple-*` tags, where the worker is registered |
| `src/pwa.ts`, `src/__tests__/pwa.test.ts` | As it is | Registering the worker (the rest of it is in `updates.md`) |
| `src/install-prompt.ts`, `src/__tests__/install-prompt.test.ts` | As it is | Holding `beforeinstallprompt` for the first-visit page, and its test |
| `src/ui/first-visit.tsx`, `src/ui/util/first-visit.ts`, `src/store/started.ts` | As it is | The first-visit gate and what counts as a new browser |
| `src/ui/__tests__/first-visit.test.ts`, `src/store/__tests__/started.test.ts` | Changed: the key of a save of your own, the prefix in the sample keys | Their tests |
| `src/ui/landing/landing.tsx`, `src/ui/landing/landing-install.tsx`, `src/ui/landing/const/install.ts` | As it is | The page and the install steps for each device |
| `src/components/ui/accordion.tsx` | Not taken: `shadcn add` writes yours | The install steps open in it |
| `src/ui/install-hint.tsx`, `src/store/install-hint.ts`, `src/store/__tests__/install-hint.test.ts` | As it is | The tip on Home for Safari on iOS |
| `src/ui/util/device.ts`, `src/ui/types/device.ts`, `src/ui/__tests__/device.test.ts` | As it is | Which device, which browser, installed or not |
| `src/store/util/persist.ts`, `src/store/__tests__/persist.test.ts` | As it is | Asking the browser to keep the data |
| `infra/pages/_headers` | As it is | How the host must serve `/sw.js`, `/releases.json` and `/assets/*` |
| `scripts/check-updates/check-updates.ts` | Changed: your routes and screens (`updates.md`) | The offline scenario, last in the list |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| No service worker in the build after the move to TanStack Start | `vite-plugin-pwa` writes no `sw.js` there, and the shell is written after the client build | Rule 1: `workbox-build` in a script after `vite build` |
| A file over 2 MiB was silently left out of the precache (lembrar) | Workbox's size limit only warns | Rule 3: any warning fails the build |
| One language's chunks were matched by another language's glob | `pt` is a prefix of `pt-BR` | The dot after the code in the chunk name, and a test |
| The update sheet would show old notes forever | `releases.json` in the precache is the old version's file | Rule 5, and the build's check of the written worker |
| A blank page where the first-visit page should be, offline or right after a deploy | The lazy chunk could not be loaded | The `catch` on the import: the app starts in its place |
| An iPhone user installed the app and found it empty | Safari and the installed app have separate storage | Rule 13: the first-visit page says "install first" |
| Browser checks failed when the first-visit page arrived | The page stood in front of the app | Scripts set `STARTED_KEY` before load |
| An icon tool stayed in the dependencies for a job done once (lembrar) | It was added to make the icons and never removed | Rule 9: commit the icons, test the files |
| A changed manifest or `apple-*` tag seemed to do nothing | iOS reads them when the app is installed | Remove the icon and add it again |

## What to re-check because tools change

Last verified here: `workbox-build` 7.4.1, Vite 8.4.6, `wrangler` 4.177.0, in Chromium, December
2026.

- **Whether `vite-plugin-pwa` works in a TanStack Start build yet.** If it does, the plugin is
  less code to own; the rules about what is precached still hold. All of these were open on
  30 December 2026:

  ```sh
  gh issue view 902 --repo vite-pwa/vite-plugin-pwa --json state,title
  gh issue view 940 --repo vite-pwa/vite-plugin-pwa --json state,title
  gh issue view 943 --repo vite-pwa/vite-plugin-pwa --json state,title
  gh pr view 786 --repo vite-pwa/vite-plugin-pwa --json state,title
  gh issue view 4988 --repo TanStack/router --json state,title
  ```

- **The Workbox options.** The option types ship with the package and match the installed
  version:

  ```sh
  find node_modules/.pnpm -path '*workbox-build*' -name 'types.d.ts' | head -1
  ```

  Look up `maximumFileSizeToCacheInBytes`, `navigateFallback`, `dontCacheBustURLsMatching`,
  `skipWaiting` and `clientsClaim` there before you rely on a default.
- **The built worker after any Workbox or Vite upgrade:**

  ```sh
  pnpm build                                        # ends with "precaches <n> files"
  grep -c 'url:"index.html"' dist/client/sw.js      # 1
  grep -c 'releases.json' dist/client/sw.js         # 0
  ls dist/client/assets | grep -c '^landing-'       # 1: the build fails when it is 0
  ```

- **`navigateFallback: '/index.html'` on the real host.** Cloudflare Pages answers a request for
  `/index.html` with a redirect to `/`; the local emulator shows a 308. The worker precaches
  `index.html` by that name and it works in production in both source apps. It has not been seen
  on a deploy of the reference app. On the first deploy, load the site, go offline, and reload on
  a deep link.
- **Which iOS browsers can install.** The hint and the steps are written for Safari, where their
  words were tried. Since iOS 16.4 another browser can offer Add to Home Screen from its own Share
  menu; the comment in `src/ui/util/device.ts` says what is known. Which browsers do today, and
  where each keeps the menu, was not checked. To show the hint in one, install the app from it on
  a phone first.
- **The install steps on screen.** Apple and Google rename the menu items. Read the steps in
  `src/i18n/locales/en/ui.json` under `landing.install` against a current phone.
- **Chrome's install criteria.** They decide whether `beforeinstallprompt` fires at all. After a
  manifest change, open the built site in Chrome and look at Application, Manifest for warnings.
- **Storage rules in Safari.** The seven-day deletion and the separate storage of the installed
  app are the reasons for rules 13 and 14. If Apple changes either, the first-visit page may no
  longer be needed.

## Where it came from

- The post-build `workbox-build` script: lembrar first, then xcats PR #36 when it moved to
  TanStack Start. xcats had `vite-plugin-pwa` before that (PR #18).
- The failure on any Workbox warning: lembrar. Leaving `releases.json` out: xcats PR #80.
- The named language chunks: xcats, with its i18n work.
- The hand-written manifest, the white colors, the committed icons and the removed generator, the
  install hint on Home, `persist()`: lembrar.
- `beforeinstallprompt` held early, and the first-visit page with install steps for each device:
  xcats PR #116.
- New in the reference app: `svg` in the precache patterns, and the build's check of the worker it
  wrote.

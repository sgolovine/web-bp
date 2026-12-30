# Performance

## What it is and when you need it

Two things are in this guide.

- **The performance gate.** `pnpm perf` builds your checkout and the commit it branched from,
  serves both, and runs the same user journeys on each in Chromium. It tells you whether your
  change made a journey slower. It runs on your machine, not in GitHub.
- **The rendering lessons from xcats.** What made that app drop frames or freeze on an iPhone,
  written as rules. None of them showed in Chromium, so the gate cannot catch them. They have to
  be known.

Read this before you call a change to the app done, when a feature brings a new interaction or a
costly path (it needs a journey), when `pnpm perf` warns and you need to know what that means,
when you change the probe or the scoring, and when you build anything that animates, a list that
can grow, heavy work for each item, or a full-screen flow that waits for something. Also when the
owner says it drops frames or froze on their phone.

The gate is the last pattern a new app takes up (step 15 in
[start-a-new-app.md](start-a-new-app.md)), and nothing else waits for it. The owner asked for it
by name; an app works and deploys without it, and it has something to time only once there are
screens.

**What is proven and what is not.** The gate runs in headless Chromium on a desktop, at a phone's
screen size. It was run on the reference app in a scratch repository: every journey passed, the
self-check caught a 200 ms stall, and a 120 ms block put in on purpose came out as a warning in two
batches. It has no WebKit run and no run on a phone. Compare its numbers only within one machine.

Paths in this guide are under `reference/`, the model app. Take its files one pattern at a time,
the way the table under [Reference files](#reference-files) marks each. Never take its
`package.json` or lockfile: a copy carries old versions into your app (see `start-a-new-app.md`).

## The rules

### The gate

1. **Run `pnpm perf` before you call a change to the app done.** Report the base it compared
   with, any warning, and the path of `report.md`. A warning that repeats goes at the top of your
   report, where the owner will see it: fixing it or keeping it is their decision. Use
   `pnpm perf:full` for a change to shared rendering, navigation or storage.
2. **It is not in CI. Agents are the gate.** xcats first had a GitHub workflow for it, and the
   owner asked for it to be kept out of GitHub and run by agents before they finish. No reason was
   given. What the runs show: one takes minutes and two production builds, its numbers mean
   something only on one machine, and a warning needs judgment.
3. **One measuring run on a machine at a time.** Two runs side by side time each other's builds. A
   branch compared with itself once came out 85 ms slower that way. The script takes a lock for
   the whole machine, so a second run waits. Do not run builds or tests beside it either.
4. **Compare production builds, in pairs, on the same save.** The base and the candidate run back
   to back, the other one first every second time, each in a fresh browser context with the same
   saved data. What the machine was doing at that minute then counts for both.
5. **A warning must repeat to count, and it is advice. A failure is not.** A journey that warned
   runs once more. Slower in both batches is a `warning`; in one, `inconclusive`. Neither changes
   the exit code. A journey that breaks does: repair it before you trust any timing.
6. **Judge only what a step can show.** Slow frames are judged only in a step of 34 frames or
   more. In a shorter step one frame is worth 5 to 25 points, and two builds of the same code
   differ by more than the threshold.
7. **A step ends on what the user would see, and its check fails if the step stops working.** Use
   the controls a user uses. Keep setup outside the measured part, and do not time the script's
   own speed, such as its typing.
8. **Add a journey with the feature** that brings a new interaction or a costly path. A journey
   written later measures nothing about the change that made it slow.
9. **Check the checker.** `pnpm perf:verify` blocks a page for 200 ms and expects a warning. Run it
   after you change the probe, the scoring, or the browser version.
10. **Chromium on a desktop is not a phone.** The gate catches a slower build. It does not catch
    what only WebKit does. Try what matters on a real device, and say what was not tried.

### Rendering

11. **Animate `transform` and `opacity`, nothing else.** They are drawn without layout or paint.
12. **No `backdrop-filter` over anything that animates, and none behind a full-screen cover.**
    WebKit redraws the blur on every frame that something under it changes.
13. **What is covered stops.** When a full-screen cover is up, hide or pause the page behind it.
    Nobody sees it, and its animations still take their share of every frame.
14. **Never write, on every frame, a custom property that a paint property depends on.** Each
    write restyles and repaints. Move things with `transform`.
15. **No `filter: drop-shadow` on an element that moves.** Use a plain `box-shadow`. It was one
    of four causes of a drag at 7 frames a second in WebKit that Chromium did not show.
16. **A list that can grow is capped or virtualized, and is tried with a large save in the first
    week.** The dev tools seed one.
17. **A list that scrolls in a region of its own gets `scrollbar-gutter: stable`.** A scrollbar that
    appears makes the content narrower, rows flow again, and a restored scroll position points
    somewhere else.
18. **Every wait has a timeout and a fallback, and every full-screen state keeps a way out.** A
    button that stays disabled until something finishes is a dead end when it never finishes.
19. **A failed `import()` leads somewhere.** After a deploy the file an old page asks for may be
    gone.
20. **Heavy work for each item shows a placeholder at once, runs only for what is on screen, and
    can be canceled.** A heavy screen that is rarely used is a lazy chunk.
21. **A component that ticks keeps its own clock.** A timer in a parent renders the whole screen
    every second.

Nothing moving after an action is a rule of the same family; it is in `screens.md`.

### The first bundle

22. **The build prints no size warning, and the limit sits just above the first bundle's real
    size.** Then a warning means one thing: something got into the bundle every user downloads
    before the first screen. Find what it is before you raise the limit. What the first screen
    does not need becomes a lazy chunk, except the update sheet and the error screen: both are
    needed at the moment a chunk may fail to load.

## How it works

### What a run does

```sh
git fetch origin main
pnpm perf                                  # the quick run: journeys marked smoke, 5 pairs
pnpm perf:full                             # every journey, 15 pairs
pnpm perf --base <ref>                     # for a stacked branch: its parent
pnpm perf --scenario <id> --trace          # one journey, and a trace of the candidate
```

`scripts/perf/perf.ts`, step by step:

1. It refuses to start anywhere but the repository root (`assertAtRoot`).
2. The base is `git merge-base HEAD origin/main`, or of `--base`: where your branch left the base,
   so what the base gained since is not held against you. It makes the results folder, and then
   waits for the lock. Nothing is built or measured before it has the lock.
3. The base is built in a clone in the temp folder (`git clone --shared --no-checkout`, then
   `pnpm install --frozen-lockfile` and `pnpm build`). It runs the base's own code and install
   scripts, so choose a base you trust.
4. The candidate is your working tree as it is, uncommitted edits included, built in place. That
   overwrites `dist/`.
5. Both `dist/client` folders are served on loopback ports with Vite's `preview()` API, called
   with `configFile: false`, so it is a plain file server and not the framework's.
6. For each journey, each pair runs the journey once on each build. A second batch follows only
   if the first warned.
7. It writes `perf-results/<time>/report.md` and `report.json` after every journey, so a run that
   dies keeps what it measured. Git ignores the folder.

Each trial (`scripts/perf/trial.ts`) gets a fresh browser context with:

| Setting | Value | Why |
| --- | --- | --- |
| Viewport | 375×812 at 2× | The phone the app is designed for |
| `serviceWorkers` | `'block'` | Each build must be timed from the network, not from the other trial's cache. Offline speed is not measured |
| `reducedMotion` | `'no-preference'` | The animations run, as for most users |
| Locale and time zone | `en-US`, UTC | The journeys find controls by their English names |
| `storageState` | a save made by `scripts/perf/fixture.ts` | The same data in every trial, with the "started" key, so the first-visit page is not in the way |
| An init script | `scripts/perf/probe.js` | The frame sampler, in the page before the app |

The save is built by the app's own seeding code with a fixed date (`FIXTURE_NOW`), and the probe
replaces `Math.random` with a seeded generator. Two trials then differ only by the build.

Before each trial the probe watches 20 idle frames on a blank page. A machine whose idle frames
are not steady is too busy to measure on, and the trial is refused. A pair whose two builds ran at
refresh rates more than 15% apart is refused too. Either one shows as a "Runner failure" for that
journey and a non-zero exit. Quiet the machine and run again.

### What is measured

For each step of a journey:

| Metric | What it is | Judged |
| --- | --- | --- |
| `ms` | From the start of the action to the first frame after its check passed. For a step that loads the document, from the start of that load | Yes |
| `slowPercent` | The share of frames that took over 1.5 times the idle frame | Only in a step of 34 frames or more |
| `worst` | The longest gap between two frames | No, `info` |
| `longTasks` | Main-thread tasks of 50 ms or more | No, `info` |

And for the journey as a whole, for reading only: `nodes`, the number of DOM nodes, and `jsBytes`,
the bytes of JavaScript loaded (`scripts/perf/read-resources.ts`). Both are read at the end of the
journey. A journey that measures its launch also gets `<step>.jsBytes`, read right after that
step: in `items-start` it is `startup.jsBytes`, and it is what a launch downloads. A jump in any of
them is worth a look even when the times pass.

### How a result is judged

`compare` and `judge` in `scripts/perf/util.ts`. The statistic is the middle value of the paired
differences, not the difference of the two middles.

- **Time:** a warning needs the paired change to be at least 30 ms **and** at least 10% of the
  base. Both, so that neither 30 ms on a one-second step nor 12% of a 40 ms step raises it.
- **Slow frames:** 3 percentage points more, in a step long enough to judge.
- **Status:** `pass`, `info` (shown, never judged), `inconclusive` (over the line in one batch of
  two), `warning` (in both).

The report is one table for each journey:

```
| Phase | Metric | Base | Candidate | Paired change | Status |
```

with the command to replay that journey above it.

When you get a warning:

1. Reproduce it: `pnpm perf --scenario <id> --trace --base <the base from the report>`. Open the
   trace it saves in `perf-results/` with `pnpm exec playwright show-trace <file>`. The trace is of
   the candidate only, recorded in one more trial after the scoring, so that recording does not
   slow what is measured.
2. If it does not come back, say so in your report, with both results.
3. If it does, fix it, or say why the change is worth the cost, at the top of your report. xcats
   found a real one this way: a screen went from about 45 ms to 113 ms, in every rerun. It was
   reported and nobody picked it up. A warning that repeats is a decision for the owner, so put
   it where they will see it.

To see how noisy the machine is, compare a clean checkout with itself: `pnpm perf --base HEAD`.
Whatever that reports is noise.

### The journeys, and adding one

`scripts/perf/scenarios.ts` holds them. The reference has three:

| Id | Save | Steps | In the quick run |
| --- | --- | --- | --- |
| `items-start` | 100 items | `startup` (cold), `warm-reload` | Yes |
| `section-tour` | 100 items | `home`, `menu`, `items`: each section, a lazy chunk the first time | Yes |
| `new-item` | 500 items, the most a list can hold | `open` the full-screen task, `save` and see the list with the new item | No |

A journey is an object with a route to start on, a save size, and a `run(page, measure)` function:

```ts
await measure('open', async () => {
  await page.locator('a[href="/items/new"]').click();
  await name.waitFor();
});
```

How to write one, from the comment at the top of that file and what went wrong before:

- **Give it a stable id.** Reports are compared by it.
- **Each `measure` is an action and a check.** The check is something the user would see, and it
  must fail if the step stopped working. `new-item` goes further and reads storage at the end: on
  screen is not yet saved.
- **Find controls the way a user does,** by role and name or by address. So a changed English text
  can break a journey; run the gate after changing one.
- **Setup stays outside `measure`.** Waiting for the list before the first click is not part of
  the step.
- **A step that loads or reloads the document passes `{ fromLoad: true }`** as the third argument
  of `measure`, as both steps of `items-start` do. Its clock then starts with that load and not
  with the action: every document has a clock of its own, and the old one's is gone after a
  reload. Leave it out and the run stops with "The step … loaded the page anew" and the name of
  the option (`scripts/perf/trial.ts` compares the document's time origin before and after the
  step). The names of the steps mean nothing to the harness. A launch measured this way is also
  what gives the `<step>.jsBytes` row; a reload gives none.
- **Do not measure the script's own speed.** Typing a name came out at 130 ms or 260 ms on the
  same build, a frame or two for each key, so `new-item` types outside the measured part.
- **`smoke: true` only for common, fast paths.** The quick run is the one every change gets.
- **A journey for a screen the base does not have** names that screen's source file in
  `featureFile`. The base cannot run it, so only the candidate is timed and the report says "new
  coverage".
- **Pick the save size on purpose.** A list is timed at the size where it hurts, which is its
  cap.

### The lock

`scripts/perf/lock.ts` writes a file with the process id in the temp folder (`LOCK_FILE`) and
removes it at the end. A second run, from any checkout of the app on the machine, waits and looks
again every two seconds. A lock left by a process that no longer exists is taken over.

In xcats the lock was an agreement between agents, kept by wrapping the command by hand. One
thread forgot. Inside the script nobody can.

The name of the lock file holds the app's name. Change it in a new app, or two different apps wait
for each other. That may be what you want on one machine.

### The self-check

`pnpm perf:verify` (`scripts/perf/verify.ts`) runs the probe on a blank page, blocks the main
thread for 200 ms, and expects the worst frame to be at least 190 ms and the scoring to call it a
warning. It proves that the probe sees a stall and that the thresholds would report one. A gate
that cannot fail is worse than none.

### What the gate does not do

- **No WebKit.** Every cause of the iOS frame drops below was invisible in Chromium.
- **No phone.** Desktop input, a desktop processor, no heat, no touch.
- **No service worker.** It is blocked, so offline start is not timed.
- **Slow frames are not judged in the reference's three journeys today.** Every step in them is
  shorter than 34 frames, so only time is judged. A journey with a long scroll or drag would be.
- **`jsBytes` is not what a launch downloads in a journey that reloads.** It is read at the end,
  and after a reload the browser can report 0 for files it took from its cache. Read
  `startup.jsBytes` there.

One finding from running it on the reference app, left as it is: saving into a full list of 500
items takes about half a second, with one frame gap of about 280 ms. The list is not virtualized;
it is capped at 500. If your app's list can be longer or its rows heavier, that is where to look
first.

### The first bundle, and what is in it

The first bundle is the one script the shell loads before anything is drawn: `assets/index-….js`
in the build's output. In the reference app on 30 December 2026 it was 777.37 kB, 263.37 kB
gzipped, and `chunkSizeWarningLimit` in `vite.config.ts` is 800. By share of its code before
minifying:

| What | Share | Why it is there |
| --- | --- | --- |
| React and React DOM | 33% | Everything renders with it |
| The UI SDK | 23% | The button, the toasts, the dialog, the appearance script, the color conversion for `theme-color` |
| TanStack Router and Start, with the serializer Start brings | 17% | The router, and the code that takes over the prerendered shell |
| vaul, with the Radix dialog it is built on | 11% | The update sheet is a drawer on phones. From `md` up the section menu is one too |
| i18next, react-i18next and the language detector | 8% | Every text goes through it, and the English texts are in the bundle |
| The app's own code | 4% | The root route, the gates, the update rules, the themes, the English texts |
| The class helper and the icons used at the root | 4% | |

Each screen is a chunk of its own (TanStack Start splits a route's component out by itself), and
so are the first-visit page, the dev tools and every language but English. The largest of those
was 55 kB.

**What stays in on purpose.** A phone's first screen opens no drawer, so vaul looks like the thing
to move: built with a stub in its place, the bundle was 691.61 kB, 236.58 kB gzipped. It stays,
because the update sheet needs it and the update sheet must not be a lazy chunk. The sheet opens
when a newer build is on the host. The files of the running build are then no longer there, and a
chunk asked for at that moment can only come from the service worker's cache. A page without a
worker would get the shell in place of the script, and the offer would never show. The error
screen stays in for the same reason ([app-shell.md](app-shell.md), rule 14). That the host no
longer serves the old files was not tried on Cloudflare; the emulator answers a missing file
under `/assets/` with the shell ([ci-and-deploy.md](ci-and-deploy.md)).

**To see what a bundle holds,** add a plugin to a copy of the Vite config, outside the
repository. Its `generateBundle(options, bundle)` hook gets every chunk, and
`chunk.modules[id].renderedLength` is the size of each module in it before minifying. Sum by
package. To weigh one library after minifying, build once with `resolve.alias` pointing it at a
stub and compare the two sizes. Both were done for the numbers above.

**In a new app** Vite's own limit is 500 kB. A trial app with the shell, the themes, i18n and
the navigation was still under it, at 484 kB; the reference app, with every pattern, is not. Set
the limit when the build first warns, just above what the build prints, with a comment that says
what the bundle holds.

### The rendering lessons, with what happened

**Frame drops on iOS only (xcats PR #86).** Dragging fell to 7 or 8 frames a second in WebKit and
was smooth in Chromium. Four causes together:

- The page behind a full-screen cover kept 21 animations running under a full-screen
  `backdrop-filter` blur (rules 12 and 13).
- Animations that never end, on large scaled layers.
- A drag wrote a CSS custom property on every frame, and a `box-shadow` depended on it (rule 14).
- `filter: drop-shadow` on the moving elements (rule 15).

The fix hid the app once the cover was up, dropped the blur behind it, moved with `transform`
only, and used a plain `box-shadow`. It then ran at about 50 frames a second in WebKit on Linux.
Nobody measured it on the phone.

The reference app keeps the small blur that the generated dialog and drawer overlays come with,
and nothing on its pages keeps animating under an open sheet. It had one such thing, and it shows
how easily this comes in: each row of the Language screen keeps room for a spinner, so that
nothing moves when it shows, and the spinner had its `animate-spin` class all the time and was
only hidden with `opacity-0`. A hidden animation still runs. The class is now there only while
that row loads (`src/ui/language-list.tsx`). To look for the same thing on a screen of yours, run
`document.getAnimations().length` in the console while nothing should be moving. If your pages
must animate, pause them while something is open, or take the blur out of the overlay.

A related trap from the same family, in `sheets-and-dialogs.md`: a dialog rendered inside an
element with `backdrop-filter` is placed wrongly on iOS.

**The frozen app (xcats PR #85).** On the iPhone the app stopped answering and had to be killed. A
full-screen flow had a button that was disabled until an image finished rendering, with no
timeout and no close button. Two things could keep the render from finishing: a web worker that
died without a word, whose promise was awaited forever, and a lazy chunk that no longer existed
because a deploy had replaced the files under an open app. Five versions went out that day.

The fix is rules 18 and 19: unlock after five seconds, keep a way out on every full-screen state,
replace a worker that is silent for ten seconds. In the reference app the first-visit page's
`import()` has a `catch` that starts the app in its place. Its other lazy chunks are all in the
service worker's precache, so once the worker is in, a deploy does not take them away from a
running app. A route whose chunk still fails to load shows the error screen with a Reload button
(`src/ui/error-screen.tsx`; see `app-shell.md`). A chunk you leave out of the precache needs its
own fallback.

**Five thousand tiles (xcats PR #58).** Every item of a collection mounted a component with its
own canvas. With 5,000 items that was an 11-second cold launch. It was found when the owner's own
save had grown, not before. Hence rule 16: decide for every list whether it is capped or
virtualized, and seed a large save from the dev tools in the first week (`SEED_COUNTS` in
`src/ui/const/dev-tools.ts`; see `settings-and-info.md`). The reference caps its list
(`MAX_ITEMS`) and does not virtualize.

**The scrollbar and the restored scroll (xcats PR #58).** A scroller got its scrollbar only once
the content was taller than the screen. The grid became narrower, rows flowed again, and the
restored scroll offset pointed at other rows. Rule 17. In the reference the page itself scrolls
on most screens. The one page with a scroller of its own, the Items list, has
`[scrollbar-gutter:stable]` (`src/ui/items.tsx`). The scrolling parts of its sheets and drawers do
not: they restore no position and hold no grid.

**Noise taken for a slowdown (xcats, four threads).** Warnings that were another agent's build
running at the same time. Rules 3 and 5.

### What was set aside

| Alternative | Why not |
| --- | --- |
| The gate as a GitHub workflow | Built in xcats and taken out again at the owner's request (rule 2) |
| A WebKit run in the gate | Named as the way to catch the iOS causes, and never built. WebKit on Linux is also not iOS |
| Counters for canvases and draw calls | xcats had them for its own drawing. A plain app has nothing to count |
| Judging slow frames in every step | Rule 6: it warned on noise in short steps |
| Timing how fast the script types | It measured the script |
| A variant of each journey from the first-visit page | xcats had one. Here the fixture always starts past that page |

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.
The marks here come from the files alone: no port has taken the performance gate yet.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `scripts/perf/perf.ts` | Changed: `scenario.items`, the size of your save | The run: base, pairs, the second batch, the reports, the exit code |
| `scripts/perf/scenarios.ts` | As a model | The journeys, and the comment on how to add one |
| `scripts/perf/const.ts` | Changed: the lock file's name | Every threshold with its reason |
| `scripts/perf/builds.ts` | Changed: the temp folder's name | Building the base in a clone and serving both builds |
| `scripts/perf/trial.ts` | As it is | One run of a journey: the browser context, the calibration, the probe |
| `scripts/perf/probe.js` | As it is | The frame sampler that runs in the page |
| `scripts/perf/util.ts` | As it is | `compare`, `judge` |
| `scripts/perf/types.ts` | Changed: the `items` field, the size of your save | The statuses, the shape of a journey |
| `scripts/perf/fixture.ts`, `src/store/dev-seed.ts` | As a model | The save every trial starts from |
| `scripts/perf/lock.ts` | As it is | One run on the machine at a time |
| `scripts/perf/verify.ts` | As it is | The self-check |
| `scripts/perf/read-resources.ts` | As it is | DOM nodes and JavaScript bytes |
| `scripts/perf/__tests__/util.test.ts`, `scripts/perf/__tests__/lock.test.ts` | As it is | Tests of the scoring and the lock |
| `scripts/perf/__tests__/fixture.test.ts` | As a model | The fixture read back through your store |
| `package.json` | Not taken: pnpm writes yours | The scripts `perf`, `perf:full`, `perf:verify` |
| `vite.config.ts` | Not taken: the scaffold wrote yours | `chunkSizeWarningLimit`, with what the first bundle holds |
| `AGENTS.md` | As a model | "Performance": what an app tells its agents |
| `src/ui/first-visit.tsx` | As it is | A lazy chunk whose failed load leads somewhere |
| `src/ui/const/dev-tools.ts`, `src/ui/dev-tools.tsx` | Changed: your sample data and your tools | Seeding a large save |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| A branch compared with itself came out 85 ms slower | Two measuring runs, or a build, on the machine at once | Rule 3: the lock is inside the script |
| A warning that was gone on the next run | Noise | Rule 5: a second batch, and `inconclusive` |
| Slow-frame warnings on short steps, run after run, on the same code | One frame was worth more than the threshold | Rule 6: judged only from 34 frames |
| A typing step took 130 ms or 260 ms on the same build | It timed the script's key presses | Rule 7: the script's own speed is not timed |
| A real slowdown, the same in every rerun, was reported and never picked up | A warning is advice, and it was one line in a long report | Rule 1: at the top of the report; the owner decides |
| The journeys broke when unrelated UI changed | They find controls by English names, and the first-visit page stood in front | `en-US`, and the "started" key in the fixture |
| Dragging at 7 or 8 frames a second on an iPhone, smooth in Chromium | Animations under a full-screen blur; a custom property written every frame; `drop-shadow` on moving elements | Rules 12 to 15 |
| The app froze on an iPhone and had to be killed | A full-screen state waited forever on a worker or a chunk, with no way out | Rules 18 and 19 |
| An 11-second cold launch with a large save | 5,000 items, each mounted with its own canvas | Rules 16 and 20 |
| A restored scroll position pointed at other rows | A scrollbar appeared and made the content narrower | Rule 17 |
| The JavaScript size read 0 | It was read after a reload, when the files came from the cache | `startup.jsBytes`, read right after the launch step |
| The build warned "Some chunks are larger than 700 kB" and nobody looked | The limit was set when the bundle was 620 kB. i18next, the drawer library and the update sheet came in later, and the comment beside the limit still gave the old size | Rule 22: no warning in the build, and the limit just above the real size |
| Trap, guarded since a review of the reference app: a step that reloaded the page reported a wrong time, or the run stopped with "Invalid measurement" | The harness knew two step names whose clock starts with the document. A reload under any other name was timed from the old document's clock | The step says it itself with `{ fromLoad: true }`, and a step that loads a document without it stops the run |

## What to re-check because tools change

Last verified here: Playwright 1.66.1 with its Chromium, Vite 8.4.6, Node 24, December 2026.

- **The checker, after any Playwright upgrade:**

  ```sh
  pnpm exec playwright install --dry-run chromium   # what it will fetch, and where
  pnpm exec playwright install chromium
  pnpm perf:verify
  ```

  The browsers are in one cache for the user, shared by every project on the machine, and an
  install can remove a build another project runs (`stack.md`, "Playwright").

- **The noise on your machine,** before you trust a threshold that was set on another:

  ```sh
  pnpm perf --base HEAD
  ```

  If a clean checkout warns against itself, the machine is busy or the thresholds in
  `scripts/perf/const.ts` are too tight for it.
- **That Vite's `preview()` with `configFile: false` still serves plain files.** The command
  `vite preview` in a TanStack Start project starts the framework's server, which is not what
  users get. A run prints no address and closes both servers at its end, so after a Vite major
  start the same server by hand, after `pnpm build`:

  ```sh
  node --input-type=module -e "
  import { preview } from 'vite';
  const server = await preview({
    configFile: false,
    build: { outDir: 'dist/client' },
    preview: { host: '127.0.0.1', port: 0 },
  });
  const [url] = server.resolvedUrls.local;
  const shell = await (await fetch(url)).text();
  const other = await fetch(url + 'no/such/path');
  console.log(other.status, (await other.text()) === shell);
  await server.close();
  "
  ```

  It must print `200 true`: an unknown path gives the app's shell.
- **The first bundle's size, after any upgrade of React, the UI SDK, the router or i18next.**
  `pnpm build` prints it. Move `chunkSizeWarningLimit` to just above the new size and correct the
  comment. Reference: 777.37 kB with the limit at 800.
- **The long-task observer.** `longTasks` comes from a `PerformanceObserver` that Chromium has. In
  another browser the column may be empty.
- **WebKit and `backdrop-filter`.** Rule 12 is what WebKit did in December 2026. If you want a
  blur over moving content, try it on a real iPhone first, and keep the answer with the date.
- **Whether a WebKit run has become worth adding.** Playwright ships a WebKit build. It is not
  Safari on iOS, and service workers and some timing APIs differ. Nobody tried the gate on it.

## Where it came from

- The gate: xcats PRs #72 and #78. The second took it out of GitHub and put it in the agents'
  checks.
- The second batch for a warning, and the lock as an agreement between agents: xcats, 22 to
  24 December.
- The frame drops: xcats PR #86. The freeze: PR #85. The tiles and the scrollbar gutter: PR #58.
- lembrar has no performance check.
- New in the reference app: the lock inside the script, the refusal to run outside the repository
  root, slow frames judged only in long steps, JavaScript bytes read right after startup, typing
  left out of the measured part, and `fromLoad` in place of a list of step names in the harness.

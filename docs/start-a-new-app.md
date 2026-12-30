# Start a new app

## What it is and when you need it

This is the order of work for a new web app for the owner: what to ask first, the command that
makes the project, what to remove from it, the patterns in the order to add them, what the owner
has to do outside the repository and when, and what "done" means for a first version.

Read it when you are asked to start an app. Then read each guide a step points to, when you reach
that step. You do not need the other guides before you begin.

## The one rule

**Versions and the project's skeleton come from today's scaffold. Patterns come from `reference/`,
one at a time, each after its guide. Never start from a copy of `reference/`.**

Starting from a copy looks faster. It is not, and it is forbidden:

- **It carries old versions into the new app.** `reference/package.json` and `pnpm-lock.yaml`
  hold what was current in December 2026, and they are older every day this is read. The UI SDK
  alone ships a new beta about every week. A copied lockfile starts the new app behind, without
  the fixes made since, and the first day goes to upgrades with nothing to tell you which
  breakage came from which package. This is the owner's reason for the rule.
- **It carries a whole app you did not ask for.** The reference has an Items feature, two themes,
  two languages, a moved screen with its redirect and a dev tools page with test benches. All of
  it would have to be found and deleted, and what is left behind is what the owner has had to ask
  agents to remove before.
- **A pattern you took with its guide, you have read.** Each guide says which details are
  load-bearing and what broke before. An agent that pasted a folder has not read it, and tends to
  break it on the first change.

The right start is one command and a short tidy-up, both written out below and run on 30 December
2026.

### Where the line is

The rule is about where the versions and the project come from. It is not a rule to retype. More
than half of the reference's files hold nothing of the app: no name, no key, no text. In the
trial port under [What was run](#what-was-run-to-write-this-guide), half of the new app's lines
ended equal to the reference's, file for file, with no folder copied and every package added
that day. That is the rule kept.

- **Never:** start from a copy of `reference/` or of a folder inside it; copy `package.json`,
  `pnpm-lock.yaml` or `node_modules`; install a version because the reference has it.
- **Always from today:** the project is the scaffold's. Add a dependency with `pnpm add`, which
  takes today's version. Type a script into `package.json` as its guide gives it. Add a component
  with `pnpm exec shadcn add`.
- **One pattern at a time:** take a pattern's files when you reach its step, after you have read
  its guide, and only the files the first version needs.

Each guide's table of reference files has a column, "Take it", that says how each file is taken:

| Mark | What the file is | What you do |
| --- | --- | --- |
| **As it is** | Nothing of the app is in it: the storage gate, the drawer wrapper, the update code | Take the file whole. Do not reword it: every line may be load-bearing |
| **Changed** | The same, but for the few things the mark names: the key prefix, the app's name, the paths that count as the app | Take the file and change those things |
| **As a model** | The app's own: its screens, its texts, its data, the lists that name them | Write yours after it, with your names |
| **Not taken** | The scaffold or a tool writes it in your project: `package.json`, the lockfile, `tsconfig.json`, the route tree, a generated component | Keep yours and edit it as the steps say. The reference's shows where it ends up; for a generated component, [sheets-and-dialogs.md](sheets-and-dialogs.md) lists the changes to make |

Five things hold for every file you take:

1. **It must pass today's checks in your project:** the type check, lint and its tests. Where a
   tool's API has moved since the guide's date, the tool's current docs win and the file changes to
   fit. The guide's "What to re-check" says where to look.
2. **Its texts come with it.** A taken file reads its texts by key. Take those keys from
   `src/i18n/locales/en/ui.json` word for word, and none of the others.
3. **An example may name the reference's Items,** in a comment or in a test's data. Put your own
   thing there and change nothing else.
4. **What your app does not use stays out:** a kind of row, a prop, a variant that nothing calls.
   A mark is not a reason to keep dead code.
5. **A file many steps touch is built up, not taken at once.** The root route, the router file,
   the shell and the stylesheet are these; [What each step adds](#what-each-step-adds) says what
   each holds after each step.

The marks come from the trial port, compared with the reference file by file, and then from each
file itself. The trial had one language and one theme and did not port steps 13 to 15: the marks
for the second language's files, the workflows and the performance scripts come from the files
alone.

## Before you start

### Plan first

A new app is structural work, and the owner's rule is a plan before code
([working-with-the-owner.md](working-with-the-owner.md)). Reply with a short plan, then stop: no
command and no code until the owner says go. Silence is not a go-ahead. If they already told you
to go ahead without a plan, or the request says that nobody will answer, the defaults below stand
at once: put the plan at the top of your report.

**If the request does not say what the app is for, ask that first.** It is the one question with
no default, and the sections and the first screens follow from it.

The plan holds:

- your answers to the six questions below, each marked as their answer or your default;
- the sections and screens of the first version, kept small;
- how the work lands. A default to propose: steps 1 and 2 are the base on `main`, because there
  is nothing to open a pull request against yet. Every later step is a branch in a worktree and a
  pull request, each based on the one before while that is unmerged. While they are stacked and
  none is merged, one worktree holds the stack: each step's branch is made there from the one
  before, since a worktree for each would cost an install each. Fourteen pull requests are many
  to review, so say which steps you would group. You open them; the owner merges;
- what you will need from the owner outside the repository, and at which step;
- the date web-bp was last verified, when it is more than two months back. It is under [What was run
  to write this guide](#what-was-run-to-write-this-guide). The tools have moved since then, so
  expect more to differ from these guides, and the owner may want web-bp checked first
  ([maintaining.md](maintaining.md)).

### Six questions, each with a default

Ask them once, in the plan, with the default. The go-ahead is for the plan. A question the owner
left unanswered when they gave it takes its default: go on with it, and list the defaults you
used in your final report.

| Question | Default | Why it matters now |
| --- | --- | --- |
| The app's name | The name in the request, as written ("Foo"). The folder, the package and the repository are that name in lower-case kebab (`foo`) | It is on the Home Screen, in the manifest and in every title. It is written once in code, as `APP_NAME` |
| The storage prefix | The folder name and a colon (`foo:`) | Every `localStorage` key starts with it, and the first-visit page shows while no such key exists. **It cannot change after users have data** without a migration |
| The sections in the bottom bar | Home, then what the request names, then Menu last. Two to five, each a one-word label with an icon | The bar, the desktop drawer and the routes are all drawn from one table of sections ([navigation.md](navigation.md)). Five is the most that fits at 320px |
| The first section's path | A path of its own (`/counters`), with `/` redirecting to it, when the section will have screens below it. `/` itself only for a hub with no screen under it | The bar cannot keep a link to `/` lit on a screen below it ([navigation.md](navigation.md), rule 18). A path that shipped has to keep working, so it is chosen now. A default the owner has not confirmed |
| The Cloudflare Pages project name | The repository name | The owner creates the project under this name, and the deploy workflow reads it from a repository variable |
| The languages | English only, on the i18n foundation | The foundation goes in at the start even for one language: adding it later took eleven pull requests in xcats ([i18n.md](i18n.md)). Ask only if the app should never be translated |

### Already decided: do not ask again

These are settled for the owner's apps, unless the request in front of you says otherwise. Build
them as the guides say.

- The stack ([stack.md](stack.md)).
- On phones a fixed bottom bar: an icon in a pill over a one-word label. From `md` (48rem) no bar:
  a menu button in the header opens a drawer from the left.
- The page scrolls, not a container. Each screen does one job. No tabs across the top.
- Light, dark and system modes, with themes as OKLCH tokens, one file per theme.
- Everything is saved on the device, and the site is static files. No account, no server.
- No preview deployments. A merge to `main` that changes the app makes a release, and only a
  release is deployed.
- Updates are offered in a sheet with the notes of the new version; nothing reloads by itself.

### Tell the owner what they will have to do

Say this in the plan, so it does not come as a surprise in the middle. Details are under
[What the owner does outside the repository](#what-the-owner-does-outside-the-repository).

1. A GitHub repository for the app, after step 2.
2. Before the pull request of step 14 is opened: a Cloudflare Pages project, an API token, two
   repository secrets, and a `main` that accepts the workflow's push. With their go-ahead you
   push the first release tag after step 11 and set one repository variable.
3. A look at the installed app on their iPhone after the first deploy. No agent can do that.

## The order of work

Each step ends with the app building and passing every check it has so far. Commit at the end of
each step, and do not start the next one on a red check.

| Step | What | Guide | Passes when |
| --- | --- | --- | --- |
| 1 | Scaffold and tidy | this guide | `pnpm typecheck`, `pnpm build` |
| 2 | Lint, format, Wrangler | [code-style.md](code-style.md) | plus `pnpm lint`, `pnpm format:check` |
| 3 | The app shell | [app-shell.md](app-shell.md), [mobile-and-ios.md](mobile-and-ios.md) | the same |
| 4 | Styling and themes | [styling-and-themes.md](styling-and-themes.md) | the same |
| 5 | State and storage, and the first tests | [state-and-storage.md](state-and-storage.md) | plus `pnpm test` |
| 6 | The i18n foundation | [i18n.md](i18n.md) | plus `pnpm i18n:check` |
| 7 | Navigation | [navigation.md](navigation.md), [sheets-and-dialogs.md](sheets-and-dialogs.md) | the same, and a look at 320px, 375px and 1280px |
| 8 | The first screens | [screens.md](screens.md), [sheets-and-dialogs.md](sheets-and-dialogs.md) | the same |
| 9 | Menu, settings, Info, dev tools | [settings-and-info.md](settings-and-info.md) | the same |
| 10 | Installable and offline | [pwa.md](pwa.md) | the build writes `dist/client/sw.js`; the app opens offline |
| 11 | Versions and user notes | [releases-and-changelogs.md](releases-and-changelogs.md) | plus `pnpm release:check` |
| 12 | Updates | [updates.md](updates.md) | plus `pnpm check:updates` |
| 13 | CI | [ci-and-deploy.md](ci-and-deploy.md) | the CI run is green on a pull request |
| 14 | The deploy workflow, once the owner's setup is confirmed | [ci-and-deploy.md](ci-and-deploy.md) | the first Deploy run is green and the site opens |
| 15 | The performance gate | [performance.md](performance.md) | plus `pnpm perf` |
| 16 | The app's own `AGENTS.md`, finished | this guide | a fresh agent can work from it |

The order has reasons. Lint comes before any feature code, because adding it later touched 366
files in xcats. The i18n foundation comes before the first screen, because every text written
before it has to be found again. Versions come before updates, because the update sheet shows
them. The owner's setup comes before the deploy workflow, because the other order gave fourteen
failed runs.

### Step 1: scaffold and tidy

Check the tools first. Use the Node and pnpm the owner's machine has; do not install others.

```sh
node --version
pnpm --version
```

This guide was run with Node 24 and pnpm 12.15.0. If the machine has an older major version of
either, stop and tell the owner: the pnpm commands below are pnpm 12's.

Run the scaffold from the folder that will hold the project (the owner keeps projects in
`~/Projects`). It makes a new folder named after the app. If a folder of that name exists, stop
and ask; do not scaffold over it. Replace `foo` with the folder name:

```sh
pnpm dlx shadcn@latest init -t start -b ui-sdk -p nova -n foo --no-monorepo --no-rtl --no-pointer -y
cd foo
```

This one command gives TanStack Start, Vite, Tailwind CSS v4, the UI SDK and shadcn/ui on the
`ui-sdk` base, with a `components.json`, one component (`button`), its own git repository and one
commit. Each flag is load-bearing:

- `-t start`: the TanStack Start template. `-b ui-sdk`: the UI SDK base, not Radix. `-p nova`:
  the preset (the style it writes is `ui-sdk-nova`).
- `--no-monorepo --no-rtl --no-pointer -y`: answer its questions, so it does not wait for you.
- **Never `-d`.** It means "defaults", and the defaults are the Next.js template on another base.

Then the tidy-up. The scaffold is made for a general audience: it brings a linter, a formatter
and devtools the owner's apps do not use, and version ranges that say `"latest"`. Run these in
order; each was run this way on 30 December 2026:

```sh
# what the apps do not use
pnpm remove eslint @tanstack/eslint-config prettier prettier-plugin-tailwindcss \
  @tanstack/react-devtools @tanstack/react-router-devtools @tanstack/devtools-vite \
  @tanstack/router-cli
rm .npmrc eslint.config.js .prettierrc .prettierignore tsr.config.json .cta.json
rm public/manifest.json public/robots.txt public/favicon.ico src/logo.svg src/lib/utils.ts
rmdir src/lib
npm pkg delete scripts.generate-routes scripts.lint scripts.format scripts.check

# real version ranges, and today's compiler
pnpm add @tanstack/react-router@latest @tanstack/react-start@latest
pnpm add -D typescript@latest "@types/node@$(node -p 'process.versions.node.split(".")[0]')"
pnpm add -D shadcn tailwindcss @tailwindcss/vite

# pin the tools, and give the app its first version
npm pkg set packageManager="pnpm@$(pnpm --version)" version=0.1.0
node -p 'process.versions.node.split(".")[0]' > .node-version

# the agent skills these packages ship are read from node_modules, not linked into the repo
pnpm approve '!@tanstack/react-router' '!@tanstack/react-start' '!@ui-sdk/core'
```

What each part is for:

| Part | Why |
| --- | --- |
| Remove ESLint and Prettier | Biome does both (step 2). Two formatters fight |
| Remove the devtools and `@tanstack/router-cli` | The dev tools are the app's own page (step 9). The Start plugin writes the route tree; the CLI and `tsr.config.json` are not needed |
| Delete `.npmrc` | It sets `legacy-peer-deps=true`. pnpm's settings live in `pnpm-workspace.yaml` |
| Delete the sample files | The manifest and icons are written in step 10. `src/lib/utils.ts` only re-exports `cn`; nothing imports it, and `src/lib/` is empty without it |
| `pnpm add …@latest` for the two TanStack packages | The scaffold writes the range `"latest"`, which pins nothing. This writes a caret range |
| `typescript@latest` | The scaffold installs TypeScript 6. The apps use 7 |
| `@types/node` at Node's major | Types must not describe an API the runtime lacks |
| `pnpm add -D shadcn tailwindcss @tailwindcss/vite` | The scaffold lists these build tools under `dependencies` |
| `packageManager`, `.node-version` | CI reads both, so it runs what your machine runs |
| `version=0.1.0` | The scaffold has no version. Releases count from it (step 11) |
| `pnpm approve '!…'` | Without it every install ends with "Agent skills awaiting approval" ([stack.md](stack.md)). It writes `skills: false` for each package under `permissions:` in `pnpm-workspace.yaml` |

Nothing in the scaffold's code refers to the deleted sample files.

Then eight edits by hand:

1. **`vite.config.ts`**: remove the `devtools` import and its call from `plugins`. Turn on SPA
   mode: `tanstackStart({ spa: { enabled: true, prerender: { outputPath: '/index.html' } } })`.
   The output path is load-bearing: the default name is `_shell.html`, which the host does not
   serve at `/` ([app-shell.md](app-shell.md)).
2. **`src/routes/__root.tsx`**: remove the two devtools imports and the `<TanStackDevtools />`
   element, and put the app's name in place of the title "TanStack Start Starter". Type the name
   for now; step 3 puts `APP_NAME` there.
3. **`components.json`**: set `"utils": "cn"`, so that components shadcn adds later import `cn`
   from the package.
4. **`pnpm-workspace.yaml`**: remove the `unrs-resolver` and `msw` lines under `allowBuilds`.
   Nothing asks for them now.
5. **`tsconfig.json`**: remove `eslint.config.js` and `prettier.config.js` from `include`. Set
   `target` and `lib` to ES2023 in place of ES2022: the code style uses `toSorted` and `with`,
   which do not type-check below it ([code-style.md](code-style.md)). Add `"node"` to `types`,
   beside `"vite/client"`: TypeScript 7 loads no `@types` package by itself, and the scripts and
   config files of later steps use Node's APIs. Leave the rest of `include` as the scaffold wrote
   it: its `**/*.ts` and `**/*.tsx` already cover `scripts/` and the config files, which the
   reference lists one by one.
6. **`src/router.tsx`**: remove `defaultPreload: "intent"` and `defaultPreloadStaleTime: 0`. The
   reference has neither, and every check of it ran that way. The routes have no loaders to
   preload.
7. **`package.json`**: give the `dev` script a port of its own in place of 3000, so that two apps
   can run at once on the owner's machine. Choose one that no tool takes by default (not 3000,
   5173 or 4173; the reference app has 5273), and write it into the app's `AGENTS.md` in step 2.
   The `preview` script gets a second port in step 2.
8. **`README.md`**: replace the template with a few lines about this app.

Now the checks. The scaffold already has a `typecheck` script (`tsc --noEmit`), and it stays as
it is:

```sh
pnpm install --frozen-lockfile     # exit 0: this is what CI runs
pnpm typecheck
pnpm build
ls dist/client/index.html          # the prerendered shell
ls dist/client/404.html            # must NOT exist: it would turn off the host's fallback
```

The build log says `Prerendered 1 pages: - /`. Commit, with a Conventional Commit message such as
`chore: tidy the scaffold`. The scaffold's own commit and this one are the base of the
repository. The scaffold made its commit with the machine's git identity, before you could set
one: where that is the wrong author, amend it now, before the second commit.

**If an install stops with `ERR_PNPM_IGNORED_BUILDS`, or installs an older version than you
expected,** that is pnpm working as intended. Read "pnpm 12: three rules that stop a scaffold" in
[stack.md](stack.md). Do not turn the rule off.

### Step 2: lint, format, Wrangler

Read [code-style.md](code-style.md) first; its "Set it up in a new app" is this step, and it
says how to prove that each rule fires. In short:

```sh
pnpm add -D -E @biomejs/biome
```

Take `biome.json` and the three plugin files in `biome-plugins/` from `reference/biome.json` and
`reference/biome-plugins/`, and set `$schema` in `biome.json` to the Biome version you installed.
Add four scripts to `package.json`:

```json
"lint": "biome lint .",
"format": "biome check --write --linter-enabled=false .",
"format:check": "biome check --linter-enabled=false .",
"check": "biome check ."
```

`format` and `format:check` run `biome check` with the linter off, not `biome format`, because
only `biome check` looks at import order.

Then bring the scaffold's own files in line, once, while the repository is still small:

```sh
pnpm exec biome check --write .   # formats, and sorts imports
pnpm lint
```

On 30 December 2026 the reference rules found two things in a fresh scaffold. The first command
fixes one by itself: `src/components/ui/button.tsx` imports React only for its types, and it
writes `import type`. The other is left for `pnpm lint` to report, and you fix it by hand:

- The stylesheet is `src/styles.css`, and the rule keeps stylesheets in `src/css/`. Move it to
  `src/css/index.css`, and change the import in `src/routes/__root.tsx` and the `"css"` path in
  `components.json`.

Biome also formats `pnpm-workspace.yaml`, so the quotes pnpm wrote there change. That is only
noise in the diff.

Add Wrangler now, not on the day of the first deploy. You need it to look at the built site, and
the decision about its install script is then made on day one:

```sh
pnpm add -D wrangler             # stops with ERR_PNPM_IGNORED_BUILDS for workerd: expected
pnpm approve-builds workerd      # the decision, written to pnpm-workspace.yaml
pnpm install --frozen-lockfile   # exit 0
```

pnpm writes the decision under `permissions:` (`workerd:`, then `build: true`), beside the
`skills: false` entries of step 1. The scaffold's own two decisions stay under `allowBuilds`:
both forms work in one file ([stack.md](stack.md), rule 2). Add a comment above the decision that
says why it is there (`reference/pnpm-workspace.yaml` has the wording). To look at the built site
the way the host serves it:

```sh
pnpm build
pnpm exec wrangler pages dev dist/client --port <a free port>
```

The command keeps running until you stop it. `/` and any unknown path both answer with the app's
page. From here on this is how you look at a build. The scaffold's `preview` script runs
`vite preview`, which is not the host: change the script to this command now, with a port of the
app's own, so that nobody judges a build with the wrong server:

```json
"preview": "WRANGLER_HIDE_BANNER=true wrangler pages dev dist/client --port <port> --compatibility-date=<today>"
```

[ci-and-deploy.md](ci-and-deploy.md), "See it locally the way Pages serves it", says what each
part is for. The reference's script also copies `infra/pages/_headers` into `dist/client` first.
That file is written in step 10, and the copy joins the script then.

Start the app's `AGENTS.md` now, with the sections that are already true (imports, code style,
dependencies, checks), and a `CLAUDE.md` that holds the one line `@AGENTS.md`. Leave out every
pointer to a file the app does not have yet: the reference's Code style section names many, and
each later step puts its own back. See [The app's own AGENTS.md](#the-apps-own-agentsmd).

Commit (`chore: add Biome and Wrangler`, or one commit for each).

**This is the moment for the GitHub repository** (the first row of the owner's table below). From
here on, each step is a branch in a worktree and a pull request, merged by the owner with a merge
commit. If the repository does not exist yet when step 3 is ready, go on in local branches and
open the pull requests when it does; do not stop to wait.

### Steps 3 to 9: the app

Read the guide for the step, then its table of reference files, and take each file the way its
mark says ([Where the line is](#where-the-line-is)). Port only what the first version needs.

**The reference shows each file finished. A step writes only its own part of it.** Four files
are touched by many steps: the root route, `src/router.tsx`, `src/ui/app.tsx` and
`src/css/index.css`. The table under [What each step adds](#what-each-step-adds) says which step
brings what, and shows the root route as it stands after step 3. At the end of a step these
files hold that step's part and nothing of a later one. A link to an icon that is not there yet,
for one, is answered by the host with the app's page.

- **Step 3, the app shell.** The head tags in the root route, routes inside `ClientOnly`, the
  storage gate (`src/store/util/ensure-storage.ts`), the pathless `_app` layout with the shell
  around the routes, unknown paths going home, and the error screen set on the router. The
  language gate arrives in step 6 and the first-visit gate in step 10; leave their places marked.
  The error screen is written three times: now with a plain `Button` and its three texts typed in
  English, in step 6 with `errorText`, in step 8 with `BigButton`. The head tags for iPhone are
  in [mobile-and-ios.md](mobile-and-ios.md): read its status bar section before you write them,
  because iOS reads some of them only at install.
- **Step 4, styling and themes.** `src/css/index.css` with the layer order, the token names, one
  theme file, the three modes, the script that sets the mode before the first paint, and
  `theme-color`. One theme is enough for a first version, and it is `src/themes/neutral.ts`
  unless the request names a color; the system that holds it is not optional. The two appearance
  keys start the key table, `src/store/const/storage-keys.ts`, one step before the store. The
  theme tests are written in step 5, when there is a test runner.
- **Step 5, state and storage.** `src/store/` with the rest of the key table (your prefix, in
  one file), the guarded read and write, and the settings save with the fields the first version
  has. Add Vitest here, with the first tests: `pnpm add -D vitest`, the `test` script, and a
  `vitest.config.ts` after `reference/vitest.config.ts` without its `setupFiles` line, which
  names a file of step 6. Not earlier: `vitest run` exits 1 when there is no test file. The
  first tests are the stores', the storage gate's of step 3 and the themes' of step 4
  (`src/themes/__tests__/`). The toast that tells the user about a failed save needs step 8:
  write `onSaveFailed` now and `useSaveFailed` then.
- **Step 6, the i18n foundation.** The language gate, the English texts as the source, the lint
  that finds a text written straight into a component, and `pnpm i18n:check`.
  [i18n.md](i18n.md), "The foundation with one language", lists what an English-only app takes
  and what waits for the second language. `pnpm add -D i18next-cli` stops for the install script
  of `@swc/core`: answer no, `pnpm approve-builds '!@swc/core'` ([stack.md](stack.md), rule 2).
  Add the `setupFiles` line to `vitest.config.ts`. From this step on, no text is typed into a
  component.
- **Step 7, navigation.** The sections table, the bottom bar, the header, and the drawer from `md`.
  The drawer is not a shadcn component here: `pnpm add vaul`, take `src/components/ui/drawer.tsx` as
  it is, and with it the last block of `src/css/index.css`, which is the drawers' answer to Reduce
  Motion ([sheets-and-dialogs.md](sheets-and-dialogs.md)). Do not run `pnpm exec shadcn add drawer`:
  it installs the UI SDK's drawer over the wrapper. Every other component comes with `pnpm exec
  shadcn add <name>`: [stack.md](stack.md), under shadcn/ui, says how to get past its overwrite
  question and why a fresh component fails lint. Each section needs its route file now, since the
  bar's links are typed against the routes: an empty hub is enough. Look at this step in a browser
  at 375px, 320px and 1280px before you go on: the bar is where most iOS layout bugs started.
- **Step 8, the first screens.** A hub for each section, then the screens below it, each as its own
  route. The responsive sheet and the confirmation come in with the first screen that needs them.
  The `Toaster` goes into the root route with the first toast, and `useSaveFailed` into `App` with
  it. After adding a route file, run `pnpm dev` once, or `pnpm exec vite build`, before `pnpm
  typecheck`: the plugin writes `src/routeTree.gen.ts` then, and until it has, the new route is a
  type error. From step 10 on `pnpm build` type-checks first, so it fails on the same error and does
  not get as far as writing the file. When the first section has a path of its own, `/` gets its
  redirect now ([navigation.md](navigation.md), "When the first section has screens below it").
- **Step 9, Menu, settings, Info, dev tools.** The Menu's rows, Appearance (with one theme, the
  mode rows alone), the confirmation switches if the app has confirmations, Info, and the dev
  tools page behind its switch. Info's
  Version row arrives in step 11, and "Check for updates" in step 12 with the dev tools' update
  sheet bench. Until then Info holds the dev tools switch alone, and its row in the Menu says
  whether they are on.

After each step: every check so far, and a look at the screen
([What done means](#what-done-means-for-a-first-version) has the widths). The project has no
browser of its own until step 12. Before that, look with the browser tool you have, or add
Playwright early (`pnpm add -D -E playwright`, then `pnpm exec playwright install chromium`):
step 12 needs it anyway. The browsers are in one cache for the user, shared by every project on
the machine, and an install can remove a build another project runs: run it with `--dry-run`
first ([stack.md](stack.md), "Playwright").

### Steps 10 to 12: installable, versioned, updatable

- **Step 10, installable and offline.** The manifest and icons in `public/`, with their links in
  the root route, the service worker build as a script after `vite build`, the first-visit page
  with its install steps, and `infra/pages/_headers`, which keeps the host from caching `/sw.js`
  ([ci-and-deploy.md](ci-and-deploy.md), "The headers"). The `preview` script copies that file
  into `dist/client` from now on. Icons are made once and committed; making them takes a
  Chromium, so this is where Playwright comes in if it has not yet. Take `src/pwa.ts` whole, with
  its test: it has no form that only registers. Until step 12 pass it an `onUpdate` that does
  nothing. The step also brings the `accordion` component (the install steps), `REDUCED_MOTION`
  in `src/ui/const/media.ts`, the two keys `started` and `install-hint`, and the text groups
  `landing` and `install`. Check offline use on the build, never on the dev server.
- **Step 11, versions and user notes.** `changelog/pending/`, the release script and its tests,
  `public/releases.json` and `CHANGELOG.md` with version 0.1.0 in them, `VITE_APP_VERSION`, and
  `pnpm release:check`. The script's tests run in scratch repositories and need nothing outside.
  One of them, `workflow.test.ts`, reads the two workflow files: it waits for steps 13 and 14.
  The script reads three files of step 12's folder: take `src/update/const.ts`, `types.ts` and
  `util.ts` now, and their test in step 12. `src/vite-env.d.ts` gets the type of
  `VITE_APP_VERSION`. `pnpm release:check` compares with `origin/main`; without a remote yet,
  pass `--base main`, or the branch below this one in a stack. This step's branch changes the
  app like any other, so it needs its own notes file, with the one line `Internal`.
  When this step is on `main`, the first release tag goes on its merge commit there, before the
  next pull request merges ("The first release of a new app" in
  [releases-and-changelogs.md](releases-and-changelogs.md)): `git tag v0.1.0`, then
  `git push origin v0.1.0`. That is a push: ask the owner first. Releases count from this tag,
  and without it the release script stops. While the steps are a stack of pull requests with
  nothing merged, there is no such commit yet: the tag waits for the merge. Nothing before the
  deploy workflow needs it but `pnpm release --dry-run`.
- **Step 12, updates.** [updates.md](updates.md) has its own order under "Add it to a new app";
  follow it. `pnpm check:updates` drives Chromium: run `pnpm exec playwright install chromium`
  once first, after a look at what it will do with `--dry-run`. This is the part that took four
  rounds to get right in xcats. Do not simplify it.

### What each step adds

No guide prints a whole `package.json`: add each package with `pnpm add` on the day, and type
each script as this table gives it. The scripts are the reference's, read from its
`package.json` on 30 December 2026. A script that names a file under `scripts/` comes with that
file.

| Step | Packages | Scripts in `package.json` |
| --- | --- | --- |
| 2 | `-D -E @biomejs/biome`, `-D wrangler` | `lint`, `format`, `format:check`, `check`, `preview` (above) |
| 5 | `-D vitest` | `"test": "vitest run"` |
| 6 | `i18next react-i18next`, `-D i18next-cli`; with a second language also `i18next-browser-languagedetector i18next-resources-to-backend` and `-D tsx` | `"i18n:check": "vitest run scripts/i18n && i18next-cli extract --ci --dry-run && i18next-cli lint"`; with a second language `"i18n:sync": "tsx scripts/i18n/sync.ts"` |
| 7 | `vaul` | |
| 10 | `-D workbox-build tsx` | `"build": "tsc --noEmit && vite build && tsx scripts/build-sw/build-sw.ts"`; `preview` gains `cp infra/pages/_headers dist/client/_headers && ` at its start |
| 11 | | `"release": "tsx scripts/release/release.ts"`, `"release:check": "tsx scripts/release/check.ts"` |
| 12 | `-D -E playwright` | `"check:updates": "tsx scripts/check-updates/check-updates.ts"` |
| 15 | | `"perf": "tsx scripts/perf/perf.ts"`, `"perf:full": "tsx scripts/perf/perf.ts --full"`, `"perf:verify": "tsx scripts/perf/verify.ts"` |

What each step adds to the four shared files. Read a column down to a step, and that is what the
file holds after it:

| Step | The root route (`src/routes/__root.tsx`) | `src/router.tsx` | The shell (`src/ui/app.tsx`) | `src/css/index.css` |
| --- | --- | --- | --- | --- |
| 1, 2 | The scaffold's, without the devtools | The scaffold's, without the two preload options | | The scaffold's `src/styles.css`, moved here in step 2 |
| 3 | The head tags, the stylesheet link, `ClientOnly` around the routes, the storage gate, unknown paths going home | `defaultErrorComponent` | A header with the app's name, and `<main>` around the routes | |
| 4 | `Preferences` around the body's content, `suppressHydrationWarning` on `<html>`, the themes' CSS in the head, the two `theme-color` tags, `ThemeColorMeta` | | | The reference's in place of the scaffold's: all of it but the two parts below |
| 5 | | | The saves, their actions and the context that shares them | |
| 6 | The `Translated` gate | | With a second language: the language switch | |
| 7 | | | The bottom bar, the menu button and the section's title in the header, the padding of `<main>` by `--bottom-nav-space` | `--bottom-nav-height` and `--bottom-nav-space`; the drawers' Reduce Motion block |
| 8 | The `Toaster` | The `fullScreen` flag in `StaticDataRouteOption`, with the first full-screen task | `useFullScreenTask` and the class for a full-height page, when a screen needs them; `useSaveFailed` | |
| 10 | The icon and manifest links, the `FirstVisit` gate, the service worker's registration | | | |
| 12 | The update state, `WhatsNew` and `UpdatePrompt` | | | |

The root route after step 3, as the trial port had it then, with lint, the type check and the
build green. The comments are left out here; take them from the reference's file, beside the
lines they explain:

```tsx
import {
  ClientOnly,
  createRootRoute,
  HeadContent,
  Navigate,
  Outlet,
  Scripts,
} from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { ensureStorage } from '@/store/util/ensure-storage';
import { APP_NAME } from '@/ui/const/app-name';
import appCss from '../css/index.css?url';

if (typeof window !== 'undefined') {
  ensureStorage(window);
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      // the tags of mobile-and-ios.md, "The head tags", but for the two `theme-color` tags
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
  component: Root,
  notFoundComponent: () => <Navigate to="/" replace />,
});

function Root() {
  return (
    <ClientOnly>
      <Outlet />
    </ClientOnly>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-dvh">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
```

The shell at that step is a `<header>` with the app's name in an `<h1>` and
`<main className="flex min-h-0 flex-1 flex-col">` around `<Outlet />`, inside
`<div className="flex min-h-dvh flex-col">`. The header's class list is the reference's.

### Steps 13 and 14: CI, then the owner, then the deploy

Step 13 is `.github/workflows/ci.yml`. It needs nothing outside the repository. Open it as a pull
request and watch its own run go green: **these workflows have never run on GitHub**, so the
first run in your app is the first real test of them. Read each failure before you change
anything, and report what you had to change so web-bp can be corrected.

Step 14 is `.github/workflows/deploy.yml`, and it has a hard order:

1. Give the owner the setup list below. Wait until they say it is done. Work on step 15
   meanwhile; it does not depend on the deploy.
2. Confirm what you can see: `gh secret list` and `gh variable list` show the names (not the
   values), and `git ls-remote --tags origin` shows the first tag.
3. Only then open the pull request that adds the workflow.

**Do not merge, or ask to merge, the deploy workflow before the setup exists.** In xcats the
workflow reached `main` first, and the next fourteen runs failed. The reference workflow now
checks for the secrets and the variable in its first step and stops before it makes a release,
but every merge to `main` would still show a failed run, and nothing checks for the project or
the tag.

### Step 15: the performance gate

[performance.md](performance.md). It compares a build of your branch with a build of its base,
so it needs a git history, and it takes a few minutes. Write its journeys for your app's own
screens.

One part of that guide does not wait for this step. When `pnpm build` first prints "Some chunks
are larger than 500 kB", read rule 22 there and set `build.chunkSizeWarningLimit` in
`vite.config.ts`. In a trial port that was at step 11, and step 12 puts the update sheets into the
first bundle on purpose. A build that warns every time hides the next warning.

### Step 16: finish the app's own AGENTS.md

By now the file has a section for each pattern, written as its step landed. Read it once from the
top as an agent that has never seen the app, and fix what is missing or no longer true. See
[The app's own AGENTS.md](#the-apps-own-agentsmd).

## What the owner does outside the repository

Give the owner this list in the plan, and again when the step comes. Most of it needs their
accounts: do not try to do those rows yourself, and never ask for a token in the conversation.
"Set it up" in [ci-and-deploy.md](ci-and-deploy.md) has each row in full, with the commands.

| When | What | Who | Why then |
| --- | --- | --- | --- |
| After step 2 | A GitHub repository for the app, with `main` pushed. Pull requests merge with a merge commit, not a squash | The owner, or you if they say so | Later steps are pull requests. The release script reads each commit |
| After step 11 | The first release tag: `git tag v0.1.0` on `main`, then `git push origin v0.1.0` | You, with the owner's go-ahead: it is a push | Releases count from the last tag |
| Before step 14's pull request | A Cloudflare Pages project: `pnpm exec wrangler login`, then `pnpm exec wrangler pages project create <name> --production-branch main` | The owner: the login opens their browser | The deploy does not create it |
| Before step 14's pull request | A Cloudflare API token with the permission Account, Cloudflare Pages, Edit, saved as the repository secret `CLOUDFLARE_API_TOKEN` | The owner | The deploy uploads with it |
| Before step 14's pull request | The Cloudflare account id as the repository secret `CLOUDFLARE_ACCOUNT_ID` | The owner | The same |
| Before step 14's pull request | The project's name as the repository variable `CLOUDFLARE_PROJECT_NAME` | You, with the owner's go-ahead: it is not a secret | The workflow reads the name from it |
| Before step 14's pull request | If `main` is protected: an exception for GitHub Actions | The owner | The release commit is pushed by the workflow's own token |
| After the first deploy | The app installed on their iPhone, and the device checklist in [mobile-and-ios.md](mobile-and-ios.md) | The owner | Nobody else can. Chromium at 375px is not an iPhone |
| After the second deploy | The update arriving in the installed app ("What to watch on the first real update" in [updates.md](updates.md)) | The owner | The update path on iOS is reasoning until a phone has shown it |

The two `wrangler` commands were not run by anyone for web-bp: they need the owner's account.
Their arguments were checked against `--help` on 30 December 2026.

## The app's own AGENTS.md

Every app has an `AGENTS.md` at its root, and a `CLAUDE.md` with the one line `@AGENTS.md`. It is
what the next agent reads, so the owner does not have to say a rule twice.

- **The model is `reference/AGENTS.md`.** Use its sections and its way of writing: a rule, its
  reason, the file that shows it.
- **Write a section when its pattern lands,** in the same pull request. A section about something
  the app does not have yet sends the next agent looking for it. By the reference's headings:

  | Step | Sections of `reference/AGENTS.md` it brings |
  | --- | --- |
  | 2 | Imports, Code style, Dependencies, and Checks, which grows by one command with each later step that adds a check |
  | 3 | Building UI, App shell, Mobile first |
  | 4 | Styling |
  | 5 | State and storage |
  | 6 | Languages |
  | 8 | Screens |
  | 10 | Offline and the service worker |
  | 11 | Releases and deploys; its "Before the first deploy" in step 14 |
  | 12 | Updates |
  | 15 | Performance |

  A section also names files as examples of its rules. When a step brings such a file, go back
  and put its pointer into the section that was written before it: Code style at step 2 can
  point at nothing yet, and by step 5 it can point at a store and its test.
- **Make it true of this app.** Your app's name, routes, key prefix, ports and scripts. Leave out
  what you did not build.
- **Keep the Checks section exact:** every command that must pass, in the order to run them.
- **Add a rule when the owner corrects something,** if a linter cannot hold it. That is what the
  file is for.

It does not point back to web-bp for its rules. The app must be workable from its own repository.

## What done means for a first version

A first version is small: the sections the owner named, working, installable and deployable.
It is done when all of this is true.

1. **A clean install passes:** `pnpm install --frozen-lockfile`.
2. **Every check in the app's `AGENTS.md` passes,** run, not assumed: `pnpm release:check`,
   `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm i18n:check`, `pnpm test`,
   `pnpm build`, `pnpm check:updates`, `pnpm perf`.
3. **You looked at it.** Serve the build with `wrangler pages dev` and open every screen at 375px
   and at 1280px, in light and in dark: the first-visit page, each section, a sheet, a
   confirmation, the Menu down to Info, and the update sheet from the dev tools. Look at 320px
   for the bottom bar. Take screenshots for the pull request.
4. **It works offline.** After one visit, stop the server and reload on a deep link
   ([pwa.md](pwa.md), "Check it offline").
5. **Nothing of the scaffold or of the reference is left over:** no sample text, no "Starter", no
   unused component, dependency or script. `grep -rni starter src scripts public` finds nothing
   (in a fresh scaffold it finds the page title, "TanStack Start Starter").
6. **The app's `AGENTS.md` describes what is there.**
7. **The first deploy is green and the site opens,** or your report says which setup step it is
   waiting for.
8. **Your report says what was not checked.** No agent can test on an iPhone, so the report says
   so and hands the owner the device checklist. It follows "When you finish" in
   [working-with-the-owner.md](working-with-the-owner.md): where the work is, each check and its
   result, screenshots, the defaults you took, the known gaps.

## When today's scaffold or a tool differs from this guide

It will. This guide records 30 December 2026.

- **The tool's current docs win; the pattern's intent stays.** If the scaffold command has new
  flags, run `pnpm dlx shadcn@latest init --help` and choose the ones that give the same result:
  the Start template, the UI SDK base, no questions asked. If an option was renamed, set the new
  one for the old reason. Each guide gives the reason.
- **If the scaffold's contents changed,** go by intent: remove any linter and formatter that is
  not Biome, any devtools, any sample file; replace any range that is not a real range; keep the
  app building after each removal.
- **Read the installed package** before you trust a guide's API details:
  `node_modules/@ui-sdk/react/docs/llms.txt`, and the skills under
  `node_modules/@tanstack/react-start/skills/`.
- **Do not fall back to the reference app's versions** to make a guide's code work as written.
  Find out what changed and write it the new way.
- **Tell the owner what differed,** in your report, so that web-bp can be corrected
  ([maintaining.md](maintaining.md)).

## What was run to write this guide

On 29 and 30 December 2026, with Node 24.22.1 and pnpm 12.15.0, in an empty folder under `/tmp`:
the scaffold command; every command of the tidy-up, in the order given; the eight edits; a clean
`pnpm install --frozen-lockfile`; `pnpm typecheck`; `pnpm build`, with `dist/client/index.html`
present and no `404.html`; Biome with the reference's `biome.json` and plugins and the four
scripts, `pnpm exec biome check --write .`, then `pnpm lint`, `pnpm format:check` and
`pnpm check` green after the stylesheet was moved; `pnpm add -D wrangler` with its error,
`pnpm approve-builds workerd` and a clean install after it; the `preview` script as step 2 gives
it, answering `/` and an unknown path with the shell; `pnpm add -D vitest` and `vitest run`
exiting 1 with no test file; `pnpm exec shadcn add` for four components, with its overwrite
question and the lint errors of what it wrote; `gh secret list`, `gh variable list` and
`git ls-remote --tags origin`.

Steps 3 to 16 were not run for this guide as a port into a fresh project. What they describe is
the reference app, which passes its checks ([stack.md](stack.md), "What was run"). One trial port
of steps 1 to 12 was made on 30 December 2026, by an agent that had only this repository: an app
with one list at `/`, one theme and one language. It ended with lint, format, type check, the
language check, the tests and the build green, `pnpm check:updates` at 13 of 13, and every route
opening with the server stopped. What it stumbled on is in the steps above and in the guides they
point to: what a step leaves for a later one, the tables under "What each step adds", the drawer
wrapper, the foundation with one language, fresh components that fail lint, a new route and the
type check, the first release's own notes file, and a first section with screens below it. Of
its 204 files, 101 were equal to the reference's of the same path, and those held half of its
lines; no folder and no package file was copied. The one rule and the marks in each guide's
table were written from that. Steps 13 to 16 are still unported, and nothing of it was merged,
deployed or opened on a phone: expect to find things, and report them.

# Start a new app

## What it is and when you need it

This is the order of work for a new web app for the owner: what to ask first, the command that
makes the project, what to remove from it, the patterns in the order to add them, what the owner
has to do outside the repository and when, and what "done" means for a first version.

Read it when you are asked to start an app. Then read each guide a step points to, when you reach
that step. You do not need the other guides before you begin.

## The one rule

**Do not copy `reference/`. Scaffold fresh, then port one pattern at a time.**

Copying the reference app looks faster. It is not, and it is forbidden:

- **It carries old versions into the new app.** `reference/package.json` and `pnpm-lock.yaml`
  hold December 2026. The UI SDK alone ships a new beta about every week. A copied lockfile starts
  the new app months behind, with every bug fixed since, and you would spend the first day on
  upgrades with nothing to tell you which breakage came from which package.
- **It carries a whole app you did not ask for.** The reference has an Items feature, two themes,
  two languages, a moved screen with its redirect and a dev tools page with test benches. All of
  it would have to be found and deleted, and what is left behind is what the owner has had to ask
  agents to remove before.
- **A pattern you port, you have read.** Each guide says which details are load-bearing and what
  broke before. An agent that pasted the files has not read them and will break them on the first
  change.

The right way is one command and a short tidy-up, both written out below and run on 30 December
2026. Never copy `package.json`, `pnpm-lock.yaml`, `node_modules`, or the `reference/` folder as
a whole. Reading a reference file and writing the same pattern in your project, with your names
and today's APIs, is exactly what the reference is for.

## Before you start

### Plan first

A new app is structural work, and the owner's rule is a plan before code
([working-with-the-owner.md](working-with-the-owner.md)). Reply with a short plan and wait for
the go-ahead. The plan holds:

- your answers to the five questions below, each marked as their answer or your default;
- the sections and screens of the first version, kept small;
- how the work lands: steps 1 and 2 as the base on `main`, because there is nothing to open a
  pull request against yet, and every later step as a branch and a pull request;
- what you will need from the owner outside the repository, and at which step.

### Five questions, each with a default

Ask them once, in the plan, with the default. If no answer comes, the default stands: go on, and
list the defaults you used in your final report.

| Question | Default | Why it matters now |
| --- | --- | --- |
| The app's name | The name in the request, as written ("Foo"). The folder, the package and the repository are that name in lower-case kebab (`foo`) | It is on the Home Screen, in the manifest and in every title. It is written once in code, as `APP_NAME` |
| The storage prefix | The folder name and a colon (`foo:`) | Every `localStorage` key starts with it, and the first-visit page shows while no such key exists. **It cannot change after users have data** without a migration |
| The sections in the bottom bar | Home, then what the request names, then Menu last. Two to five, each a one-word label with an icon | The bar, the desktop drawer and the routes are all drawn from one table of sections ([navigation.md](navigation.md)). Five is the most that fits at 320px |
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
2. A Cloudflare Pages project, an API token, two repository secrets and one variable, before
   step 14.
3. A look at the installed app on their iPhone after the first deploy. No agent can do that.

## The order of work

Each step ends with the app building and passing every check it has so far. Commit at the end of
each step, and do not start the next one on a red check.

| Step | What | Guide | Passes when |
| --- | --- | --- | --- |
| 1 | Scaffold and tidy | this guide | `pnpm exec tsc --noEmit`, `pnpm build` |
| 2 | Lint, format, Wrangler | [code-style.md](code-style.md) | plus `pnpm lint`, `pnpm format:check`, `pnpm check` |
| 3 | The app shell | [app-shell.md](app-shell.md), [mobile-and-ios.md](mobile-and-ios.md) | the same |
| 4 | Styling and themes | [styling-and-themes.md](styling-and-themes.md) | the same |
| 5 | State and storage, and the first tests | [state-and-storage.md](state-and-storage.md) | plus `pnpm test` |
| 6 | The i18n foundation | [i18n.md](i18n.md) | plus `pnpm i18n:check` |
| 7 | Navigation | [navigation.md](navigation.md), [sheets-and-dialogs.md](sheets-and-dialogs.md) | the same, and a look at 375px and 1280px |
| 8 | The first screens | [screens.md](screens.md), [sheets-and-dialogs.md](sheets-and-dialogs.md) | the same |
| 9 | Menu, settings, Info, dev tools | [settings-and-info.md](settings-and-info.md) | the same |
| 10 | Installable and offline | [pwa.md](pwa.md) | the build writes `dist/client/sw.js`; the app opens offline |
| 11 | Versions and user notes | [releases-and-changelogs.md](releases-and-changelogs.md) | plus `pnpm release:check` |
| 12 | Updates | [updates.md](updates.md) | plus `pnpm check:updates` |
| 13 | CI | [ci-and-deploy.md](ci-and-deploy.md) | the CI run is green on a pull request |
| 14 | The owner's setup, then the deploy workflow | [ci-and-deploy.md](ci-and-deploy.md) | the first Deploy run is green and the site opens |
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

Run the scaffold from the folder that will hold the project (the owner keeps projects in
`~/Projects`). It makes a new folder named after the app, which must not exist yet. Replace `foo`
with the folder name:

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
| Delete the sample files | The manifest and icons are written in step 10. `src/lib/utils.ts` only re-exports `cn`; nothing imports it |
| `pnpm add …@latest` for the two TanStack packages | The scaffold writes the range `"latest"`, which pins nothing. This writes a caret range |
| `typescript@latest` | The scaffold installs TypeScript 6. The apps use 7 |
| `@types/node` at Node's major | Types must not describe an API the runtime lacks |
| `pnpm add -D shadcn tailwindcss @tailwindcss/vite` | The scaffold lists these build tools under `dependencies` |
| `packageManager`, `.node-version` | CI reads both, so it runs what your machine runs |
| `version=0.1.0` | The scaffold has no version. Releases count from it (step 11) |
| `pnpm approve '!…'` | Without it every install ends with "Agent skills awaiting approval" ([stack.md](stack.md)) |

Then five edits by hand:

1. **`vite.config.ts`**: remove the `devtools` import and its call from `plugins`. Turn on SPA
   mode: `tanstackStart({ spa: { enabled: true, prerender: { outputPath: '/index.html' } } })`.
   The output path is load-bearing: the default name is `_shell.html`, which the host does not
   serve at `/` ([app-shell.md](app-shell.md)).
2. **`src/routes/__root.tsx`**: remove the two devtools imports and the `<TanStackDevtools />`
   element.
3. **`components.json`**: set `"utils": "cn"`, so that components shadcn adds later import `cn`
   from the package.
4. **`pnpm-workspace.yaml`**: remove the `unrs-resolver` and `msw` lines under `allowBuilds`.
   Nothing asks for them now.
5. **`tsconfig.json`**: remove `eslint.config.js` and `prettier.config.js` from `include`.

Give the `dev` script a port of its own in place of 3000 (the reference app uses 5273), so that
two apps can run at once on the owner's machine. Replace the template `README.md` with a few
lines about this app.

Now the checks:

```sh
pnpm install --frozen-lockfile     # exit 0: this is what CI runs
pnpm exec tsc --noEmit
pnpm build
ls dist/client/index.html          # the prerendered shell
ls dist/client/404.html            # must NOT exist: it would turn off the host's fallback
```

The build log says `Prerendered 1 pages: - /`. Commit. The scaffold's own commit and this one are
the base of the repository.

**If an install stops with `ERR_PNPM_IGNORED_BUILDS`, or installs an older version than you
expected,** that is pnpm working as intended. Read "pnpm 12: three rules that stop a scaffold" in
[stack.md](stack.md). Do not turn the rule off.

### Step 2: lint, format, Wrangler

Read [code-style.md](code-style.md) first. Then:

```sh
pnpm add -D -E @biomejs/biome
```

Write `biome.json` and the three plugin files in `biome-plugins/` after
`reference/biome.json` and `reference/biome-plugins/`. Set `$schema` in `biome.json` to the Biome
version you installed. Add the scripts `lint`, `format`, `format:check` and `check` as
`reference/package.json` has them. One detail in them is load-bearing: `format` and
`format:check` run `biome check` with the linter off, not `biome format`, because only
`biome check` looks at import order.

Then bring the scaffold's own files in line, once, while the repository is still small:

```sh
pnpm exec biome check --write .   # formats, and sorts imports
pnpm lint
```

On 30 December 2026 the reference rules found two things in a fresh scaffold, and you fix both by
hand:

- The stylesheet is `src/styles.css`, and the rule keeps stylesheets in `src/css/`. Move it to
  `src/css/index.css`, and change the import in `src/routes/__root.tsx` and the `"css"` path in
  `components.json`.
- `src/components/ui/button.tsx` imports React only for its types: write `import type`.

Add Wrangler now, not on the day of the first deploy. You need it to look at the built site, and
the decision about its install script is then made on day one:

```sh
pnpm add -D wrangler             # stops with ERR_PNPM_IGNORED_BUILDS for workerd: expected
pnpm approve-builds workerd      # the decision, written to pnpm-workspace.yaml
pnpm install --frozen-lockfile   # exit 0
```

Add a comment beside the decision in `pnpm-workspace.yaml` that says why it is there
(`reference/pnpm-workspace.yaml` has the wording). To look at the built site the way the host
serves it:

```sh
pnpm build
pnpm exec wrangler pages dev dist/client --port <a free port>
```

Do not use `vite preview` for that: it is not the host.

Start the app's `AGENTS.md` now, with the sections that are already true (dependencies, code
style, checks), and a `CLAUDE.md` that holds the one line `@AGENTS.md`. See
[The app's own AGENTS.md](#the-apps-own-agentsmd).

**This is the moment for the GitHub repository** (the owner's step 1 below). From here on, each
step is a branch and a pull request, merged with a merge commit.

### Steps 3 to 9: the app

Read the guide for the step, then the reference files it names, then write the pattern in your
project. Port only what the first version needs.

- **Step 3, the app shell.** The head tags in the root route, routes inside `ClientOnly`, the
  storage gate, the pathless `_app` layout with the shell around the routes, and unknown paths
  going home. The language gate arrives in step 6 and the first-visit gate in step 10; leave their
  places marked. The head tags for iPhone are in [mobile-and-ios.md](mobile-and-ios.md): read its
  status bar section before you write them, because iOS reads some of them only at install.
- **Step 4, styling and themes.** `src/css/index.css` with the layer order, the token names, one
  theme file, the three modes, the script that sets the mode before the first paint, and
  `theme-color`. One theme is enough for a first version; the system that holds it is not
  optional.
- **Step 5, state and storage.** `src/store/` with the key table (your prefix, written once), the
  guarded read and write, and the settings save. Add Vitest here, with the first tests:
  `pnpm add -D vitest`, a `vitest.config.ts` after `reference/vitest.config.ts`, and the `test`
  script. Not earlier: `vitest run` exits 1 when there is no test file.
- **Step 6, the i18n foundation.** The language gate, the English texts as the source, the lint
  that finds a text written straight into a component, and `pnpm i18n:check`. From this step on,
  no text is typed into a component.
- **Step 7, navigation.** The sections table, the bottom bar, the header, and the drawer from
  `md`. The drawer needs the vaul wrapper from [sheets-and-dialogs.md](sheets-and-dialogs.md).
  Add components with `pnpm exec shadcn add <name>`. Look at this step in a browser at 375px,
  320px and 1280px before you go on: the bar is where most iOS layout bugs started.
- **Step 8, the first screens.** A hub for each section, then the screens below it, each as its
  own route. The responsive sheet and the confirmation come in with the first screen that needs
  them.
- **Step 9, Menu, settings, Info, dev tools.** The Menu's rows, Appearance, the confirmation
  switches if the app has confirmations, Info, and the dev tools page behind its switch.

After each step: every check so far, and a look at the screen
([What done means](#what-done-means-for-a-first-version) has the widths).

### Steps 10 to 12: installable, versioned, updatable

- **Step 10, installable and offline.** The manifest and icons in `public/`, the service worker
  build as a script after `vite build`, and the first-visit page with its install steps. Icons
  are made once and committed. Check offline use on the build, never on the dev server.
- **Step 11, versions and user notes.** `changelog/pending/`, the release script and its tests,
  `public/releases.json` and `CHANGELOG.md` with version 0.1.0 in them, `VITE_APP_VERSION`, and
  `pnpm release:check`. Nothing here needs GitHub yet: the script's tests run in scratch
  repositories.
- **Step 12, updates.** [updates.md](updates.md) has its own order under "Add it to a new app";
  follow it. `pnpm check:updates` drives Chromium: run `pnpm exec playwright install chromium`
  once first. This is the part that took four rounds to get right in xcats. Do not simplify it.

### Steps 13 and 14: CI, then the owner, then the deploy

Step 13 is `.github/workflows/ci.yml`. It needs nothing outside the repository. Open it as a pull
request and watch its own run go green: **these workflows have never run on GitHub**, so the
first run in your app is the first real test of them. Read each failure before you change
anything, and report what you had to change so web-bp can be corrected.

Step 14 has a hard order:

1. Give the owner the setup list below. Wait until they say it is done.
2. Confirm what you can see: `gh secret list` and `gh variable list` show the names (not the
   values), and `git ls-remote --tags origin` shows the first tag.
3. Only then open the pull request that adds `.github/workflows/deploy.yml`.

**Do not merge, or ask to merge, the deploy workflow before the setup exists.** In xcats the
workflow reached `main` first, and the next fourteen runs failed. The reference workflow now
checks for the secrets and the variable in its first step and stops before it makes a release,
but every merge to `main` would still show a failed run, and nothing checks for the project or
the tag.

### Step 15: the performance gate

[performance.md](performance.md). It compares a build of your branch with a build of its base,
so it needs a git history, and it takes a few minutes. Write its journeys for your app's own
screens.

## What the owner does outside the repository

Give the owner this list in the plan, and again when the step comes. These need their accounts;
do not try to do them yourself, and never ask for a token in the conversation.

| When | What the owner does | Why then |
| --- | --- | --- |
| After step 2 | Creates the GitHub repository (or tells you to), and pushes `main`. Merges are merge commits, not squashes | Later steps are pull requests. The release script reads each commit |
| Before step 14 | Creates the Cloudflare Pages project: `pnpm exec wrangler login`, then `pnpm exec wrangler pages project create <name> --production-branch main` | The deploy does not create it |
| Before step 14 | Makes a Cloudflare API token with the permission Account, Cloudflare Pages, Edit, and saves it as the repository secret `CLOUDFLARE_API_TOKEN` | The deploy uploads with it |
| Before step 14 | Saves the Cloudflare account id as the repository secret `CLOUDFLARE_ACCOUNT_ID` | The same |
| Before step 14 | Saves the project's name as the repository variable `CLOUDFLARE_PROJECT_NAME` | The workflow reads the name from it |
| Before step 14 | If `main` is protected: an exception for GitHub Actions | The release commit is pushed by the workflow's own token |
| Before step 14 | Pushes the first release tag, or tells you to: `git tag v0.1.0` on the commit whose `package.json` says 0.1.0, then `git push origin v0.1.0` | Releases count from the last tag |
| After the first deploy | Installs the app on their iPhone and goes through the device checklist in [mobile-and-ios.md](mobile-and-ios.md) | Nobody else can. Chromium at 375px is not an iPhone |
| After the second deploy | Watches the update arrive in the installed app ("What to watch on the first real update" in [updates.md](updates.md)) | The update path on iOS is reasoning until a phone has shown it |

The two `wrangler` commands were not run by anyone for web-bp: they need the owner's account.
Their arguments were checked against `--help` on 30 December 2026.
[ci-and-deploy.md](ci-and-deploy.md) has the setup in full.

## The app's own AGENTS.md

Every app has an `AGENTS.md` at its root, and a `CLAUDE.md` with the one line `@AGENTS.md`. It is
what the next agent reads, so the owner does not have to say a rule twice.

- **The model is `reference/AGENTS.md`.** Use its sections and its way of writing: a rule, its
  reason, the file that shows it.
- **Write a section when its pattern lands,** in the same pull request. A section about something
  the app does not have yet sends the next agent looking for it.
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
2. **Every check in the app's `AGENTS.md` passes,** run, not assumed: `pnpm lint`,
   `pnpm format:check`, `pnpm check`, `pnpm typecheck`, `pnpm i18n:check`, `pnpm test`,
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
the scaffold command; every command of the tidy-up, in the order given; the five edits; a clean
`pnpm install --frozen-lockfile`; `pnpm exec tsc --noEmit`; `pnpm build`, with
`dist/client/index.html` present and no `404.html`; Biome with the reference's `biome.json` and
plugins, `pnpm exec biome check --write .`, then `pnpm lint`, `pnpm format:check` and
`pnpm check` green after the two fixes; `pnpm add -D wrangler` with its error,
`pnpm approve-builds workerd` and a clean install after it; `wrangler pages dev` answering `/`
and an unknown path with the shell; `pnpm add -D vitest` and `vitest run` exiting 1 with no test
file; `gh secret list`, `gh variable list` and `git ls-remote --tags origin`.

Steps 3 to 16 were not rehearsed as a port into a fresh project. What they describe is the
reference app, which passes its checks ([stack.md](stack.md), "What was run"). The first agent to
start a real app is the first to port them: expect to find things, and report them.

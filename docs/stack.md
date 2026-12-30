# The stack

## What it is and when you need it

This guide names each tool the owner's web apps are built with: what it does here, why this one,
what was set aside, the version last seen working, what is known to be moving, and how to check it
again.

Read it when you scaffold a new app, when a tool behaves differently from what a guide says, when
you are about to add a dependency, and when pnpm stops an install (go straight to
[pnpm 12: three rules that stop a scaffold](#pnpm-12-three-rules-that-stop-a-scaffold)).

**The versions here are a record of what was verified, not a target to install.** They say what
the reference app ran on 29 December 2026, so that you can tell how far today's tools have moved.
A new app takes the versions current on the day it is scaffolded
([start-a-new-app.md](start-a-new-app.md)).

## The rules

1. **Install what is current that day. Never copy `reference/package.json` or
   `reference/pnpm-lock.yaml`.** A copied lockfile carries December 2026 into every new app: its
   bugs, and none of the fixes since. The scaffold command and `pnpm add` give you today's versions
   with no extra work. What an app takes from the reference is files, one pattern at a time, and
   never a version ([start-a-new-app.md](start-a-new-app.md), "Where the line is").
2. **When a tool differs from a guide, the tool's current docs win. Keep the pattern's intent.**
   An option gets renamed; the reason for setting it does not change. Each guide says why a thing
   is done, so that you can do it the new way. Say in your report what differed, so web-bp can be
   corrected ([maintaining.md](maintaining.md)).
3. **Read a package's docs from `node_modules`, not from memory.** The UI SDK ships a new beta
   about every week and your training is older than the installed version. Its docs are at
   `node_modules/@ui-sdk/react/docs/llms.txt` (an index) and its skill at
   `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`. TanStack's skills are under
   `node_modules/@tanstack/react-router/skills/` and `node_modules/@tanstack/react-start/skills/`.
4. **Pin exactly what the reference pins exactly, for the same reasons.** `@ui-sdk/react` and
   `@ui-sdk/core`: a beta may break in any release. `@biomejs/biome`: its version is also in
   `biome.json`'s `$schema`, and a patch can add rules to the recommended preset and fail CI.
   `playwright`: the browser build must match the package. Everything else takes a caret range.
5. **One tool for each job.** Before you add a dependency, look for the job in the table below. No
   second component library, no ESLint or Prettier beside Biome, no state library, no schema
   library for search params. Each was set aside for a reason given under its tool.
6. **pnpm's safety rules stay on.** Do not turn off the release-age rule, do not allow every build
   script at once, and do not link package skills into the repository. See
   [pnpm 12: three rules that stop a scaffold](#pnpm-12-three-rules-that-stop-a-scaffold).

## The stack at a glance

"Verified" means: installed clean and run through the reference app's checks on 29 December 2026
(see [What was run](#what-was-run)). Where a tool was not exercised, the last column says so.

| Tool | What it does here | Verified on 29 December 2026 |
| --- | --- | --- |
| Node | Runs the tools and the scripts. Nothing runs on a server | 24.22.1; `.node-version` holds `24` |
| pnpm | Package manager, pinned in `packageManager` | 12.15.0 |
| TanStack Start, TanStack Router | The framework, in SPA mode: file routes, one prerendered shell, a static site | `@tanstack/react-start` 1.170.3, `@tanstack/react-router` 1.172.1 |
| React | UI | `react`, `react-dom` 19.3.1 |
| TypeScript | Type checks (`tsc --noEmit`); the native compiler | 7.1.2 |
| Vite | Dev server and build (Rolldown) | `vite` 8.4.6, `@vitejs/plugin-react` 6.4.0 |
| Tailwind CSS | Styling, with tokens in CSS | `tailwindcss`, `@tailwindcss/vite` 4.3.5; `tw-animate-css` 1.5.0 |
| shadcn/ui | Adds components as source files, on the `ui-sdk` base | `shadcn` 4.24.1, style `ui-sdk-nova` |
| UI SDK | Every component's behavior: dialogs, switches, selects, toasts | `@ui-sdk/react`, `@ui-sdk/core` 0.1.0-beta.26, exact |
| vaul | Drawers and bottom sheets, behind one wrapper | 1.1.2 |
| lucide | Icons | `lucide-react` 1.96.0 |
| Geist | The font: variable, so one file holds every weight, in six subsets | `@fontsource-variable/geist` 6.0.1 |
| i18next | Texts in more than one language | `i18next` 27.2.17, `react-i18next` 18.0.5, `i18next-browser-languagedetector` 8.3.2, `i18next-resources-to-backend` 1.3.1, `i18next-cli` 1.100.0 |
| Biome | Lint, format, import order, and three GritQL rules | `@biomejs/biome` 2.6.12, exact |
| Vitest | Unit tests, in Node | 5.1.2 |
| `workbox-build` | Writes the service worker after the build | 7.4.1 |
| Playwright | Drives Chromium for the update check and the performance gate | `playwright` 1.66.1, exact; Chromium only |
| `tsx` | Runs the TypeScript scripts in `scripts/` | 4.23.16 |
| Wrangler | Serves the build locally the way Pages does; deploys | `wrangler` 4.177.0 (`workerd` 1.20261217.1). Run locally only: **no real deploy was made** |
| Cloudflare Pages | The host: static files, and `index.html` for unknown paths | **Not verified**: no project was created |
| GitHub Actions | CI on pull requests; release and deploy on `main` | `actions/checkout@v7`, `actions/setup-node@v7`, `pnpm/action-setup@v6`, `cloudflare/wrangler-action@v4`. **Never run on GitHub**; the four multi-line step scripts were run locally |

Small helpers that came with the scaffold and stayed: `class-variance-authority` 0.7.1 and `cn`
0.5.2 (class names), `@types/node` 24.19.5, `@types/react` 19.3.4, `@types/react-dom` 19.3.0.

## pnpm 12: three rules that stop a scaffold

Each of these stops an agent in the middle of a scaffold, and each has a wrong fix that is easy to
reach for. All three were met again on 29 and 30 December 2026.

### 1. A version less than a day old is not installed

`minimumReleaseAge` defaults to 1440 minutes. pnpm resolves the newest version that is at least a
day old, also for dependencies of dependencies. It protects against a package that was just
published with something bad in it.

- What you see: `pnpm add <pkg>` installs a version older than `npm view <pkg> version` prints.
  Seen here: `tsx` 4.23.18 was published on 29 December; that day `pnpm add -D tsx` installed
  4.23.16, and on 30 December it installed 4.23.18.
- What to do: **take the version pnpm allows.** A day-old version is not a problem.
- What not to do: do not set `minimumReleaseAge` to `0`. If one package is needed on the day it
  shipped, add that one exact version to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`
  (`name@version`), with a comment that says why, and tell the owner.

### 2. An install script with no decision is an error

A dependency that wants to run a script at install needs a yes or a no in `pnpm-workspace.yaml`.
Without one the install fails, also under `--frozen-lockfile`, so also in CI and in the deploy.
This is the error that failed the deploy fourteen times in a row in xcats
([ci-and-deploy.md](ci-and-deploy.md)).

What you see, word for word from `pnpm add -D wrangler` in a fresh scaffold:

```
Error: ERR_PNPM_IGNORED_BUILDS
  × adding a new package
  ╰─▶ Ignored build scripts: workerd@1.20261217.1
  help: Run "pnpm approve-builds" to pick which dependencies should be allowed
        to run scripts.
```

The package is already in `package.json` at that point, and every later `pnpm install` exits 1
until the decision is made.

What to do: decide that one package, and write down why.

```sh
pnpm approve-builds workerd        # yes for this package; it runs the script now
pnpm approve-builds '!@swc/core'   # no for this one
pnpm install --frozen-lockfile     # must exit 0: this is what CI runs
```

pnpm 12.15.0 records each decision in `pnpm-workspace.yaml` under `permissions`:

```yaml
permissions:
  '@swc/core':
    build: false
  workerd:
    build: true
```

The scaffold writes its own two decisions in an older form, `allowBuilds`, and pnpm 12.15.0 reads
both forms from one file:

```yaml
allowBuilds:
  esbuild: true
  lightningcss: true
```

So a new app's file has both blocks, and so has `reference/pnpm-workspace.yaml`: the scaffold's
two under `allowBuilds`, and every decision made since under `permissions`, beside the
`skills: false` entries of rule 3. Leave each where it was written. A clean
`pnpm install --frozen-lockfile` passed with that file, and stopped with `ERR_PNPM_IGNORED_BUILDS`
when the `workerd` entry or the `@swc/core` entry was taken out. Add a comment above each
decision that says why. Decisions made so far:

| Package | Decision | Why |
| --- | --- | --- |
| `esbuild`, `lightningcss` | `true` | The scaffold sets them |
| `workerd` | `true` | Wrangler's local runtime. Left undecided, it fails every deploy |
| `@swc/core` | `false` | It comes with `i18next-cli`. Its script only checks for a binary pnpm already installed |
| `unrs-resolver`, `msw` | remove the entry | The scaffold lists them. After the tidy-up nothing asks for them: a clean install passes without the entries |

What not to do: do not run `pnpm approve-builds --all`, and do not allow a script you have not
looked at. A `false` is a fine answer when the package works without its script.

### 3. Packages that ship agent skills wait for an answer

`@tanstack/react-router`, `@tanstack/react-start` and `@ui-sdk/core` ship skills for coding
agents. pnpm 12 will not link them into the repository without a decision, and says so after
every install:

```
Agent skills awaiting approval: @tanstack/react-router, @tanstack/react-start, @ui-sdk/core.
Run "pnpm approve" to review them.
```

Run without a terminal, this is a notice and the install goes on. Run by a person, `pnpm approve`
with no arguments asks questions and waits. Answer once, with a no for each:

```sh
pnpm approve '!@tanstack/react-router' '!@tanstack/react-start' '!@ui-sdk/core'
```

This writes `skills: false` for each under `permissions:` and the notice stops. The reason for
"no": the skills are read where they are, in `node_modules` (rule 3), so they always match the
installed version. Linked into the repository they become files that someone has to keep up to
date.

## Each tool

### Node

- **For:** running Vite, the scripts, the tests. The app itself is static files.
- **Why 24:** it is what the owner's machine and the apps' CI run, and every tool here supports it.
  `.node-version` holds the major, and `actions/setup-node` reads that file, so CI and the machine
  agree. `@types/node` takes the same major as the runtime, so types never describe an API the
  runtime lacks.
- **Moving:** Node 26 has been the Active LTS since 28 October 2026. Node 24 is in maintenance
  until 30 April 2028. **Node 26 was not verified here.** The `engines` of Vite, Vitest, Wrangler
  and TanStack Start all allow it.
- **For a new app:** use the major the owner's machine runs (`node --version`), and write that
  into `.node-version`. Moving to 26 is the owner's call: it changes their machine and every app's
  CI together.
- **Check:** `gh api repos/nodejs/Release/contents/schedule.json -H "Accept: application/vnd.github.raw"`

### pnpm

- **For:** installs, and the `packageManager` field that tells CI which pnpm to use
  (`pnpm/action-setup` reads it).
- **Why:** the owner's apps all use it. Its release-age and build-script rules are the reason to
  keep it, not an obstacle.
- **Set aside:** an `.npmrc`. The scaffold writes one with `legacy-peer-deps=true`; delete it.
  Settings live in `pnpm-workspace.yaml`.
- **Moving:** the pin is 12.15.0 and the latest 12.x on 30 December 2026 was 12.31.0; nobody read
  what changed between them. pnpm 13 is in alpha. A build decision can be written in two forms
  (rule 2 above), so read what your pnpm writes.
- **For a new app:** pin the pnpm on the owner's machine:
  `npm pkg set packageManager="pnpm@$(pnpm --version)"`.
- **Check:** `npm view pnpm version dist-tags`, then `pnpm approve-builds --help` and
  `pnpm approve --help` for the current arguments.

### TanStack Start and TanStack Router

- **For:** file-based routes, typed search params, scroll restoration, and a build that writes a
  static site with one prerendered `index.html` ([app-shell.md](app-shell.md)).
- **Why:** SPA mode gives a static site for Cloudflare Pages with no server, and the router keeps
  view state in the URL with types. Both of the owner's apps moved to it (lembrar PR #21, xcats
  PR #36).
- **Set aside:** plain Vite with no framework (what xcats started as); server rendering of routes
  (the apps read `localStorage` while rendering, so routes render in the browser only); the
  TanStack devtools and `@tanstack/router-cli`, which the scaffold installs and the Start plugin
  does not need.
- **Moving:** Start has been stable since 1.169 (12 October 2026) and still releases often. The
  two packages have different version numbers; that is normal. The scaffold writes `"latest"` as
  their range; replace it with a real one (`pnpm add @tanstack/react-router@latest
  @tanstack/react-start@latest` writes a caret range).
- **Load-bearing option:** `tanstackStart({ spa: { enabled: true, prerender: { outputPath:
  '/index.html' } } })`. The default shell name is `_shell.html`, which Pages does not serve at
  `/`.
- **Check:** `npm view @tanstack/react-start version time.modified`, and after installing, the
  skills under `node_modules/@tanstack/react-start/skills/`. Then build and confirm
  `dist/client/index.html` exists and `dist/client/404.html` does not.

### React

- **For:** UI. The UI SDK needs React 19.
- **Verified:** 19.3.1. Nothing is moving that matters here.

### TypeScript

- **For:** `tsc --noEmit` as the type check, which is the scaffold's `typecheck` script; Vite does
  the compiling. The build runs it first.
- **Why 7:** it is the current compiler (the native one). The package is still `typescript` and
  the command still `tsc`.
- **Moving:** the scaffold installs TypeScript 6. Moving a fresh scaffold to 7.1.2 type-checked
  with no change, on 29 and again on 30 December 2026. TypeScript 7 removed `baseUrl` (write
  `paths` alone), `moduleResolution: node` and `target: es5`, and it loads no `@types` package by
  itself: list them, `"types": ["vite/client", "node"]`.
- **Also set here:** `lib` `ES2023`, so `toSorted` and `with` type-check
  ([code-style.md](code-style.md)); `verbatimModuleSyntax: true`, as the scaffold writes it.
- **Check:** `npm view typescript version dist-tags`. For an option in doubt, put it in a small
  `tsconfig.json` and run `pnpm exec tsc --noEmit`: the error names the replacement.

### Vite

- **For:** the dev server and the build.
- **Why:** TanStack Start is a Vite plugin and needs Vite 8.
- **Moving:** Vite 8 builds with Rolldown. `build.rollupOptions` is now `build.rolldownOptions`
  (the old name is ignored without a warning when both are set). `resolve.tsconfigPaths: true` is
  built in, so the `@/` alias is written once, in `tsconfig.json`, and no alias plugin is needed.
- **Do not judge the built site with `vite preview`.** It renders the app in Node and does not
  behave like the host. Serve `dist/client` the way Pages does (see Wrangler below). The
  reference's `preview` script does, so `pnpm preview` there is safe to use.
- **Check:** `npm view vite version dist-tags`, and
  `gh api repos/vitejs/vite/contents/docs/guide/migration.md -H "Accept: application/vnd.github.raw"`

### Tailwind CSS

- **For:** all styling. Tokens are CSS variables; the themes set them
  ([styling-and-themes.md](styling-and-themes.md)).
- **Why:** shadcn/ui writes Tailwind classes, and v4 keeps the whole setup in one CSS file with no
  config file.
- **Set aside:** colors written by hand in components (xcats began dark-only that way; a theme
  changes tokens, and a component names a token); `!important` to restyle a component (the layer
  order makes it unnecessary).
- **Moving:** little. The token names shadcn expects are whatever a fresh scaffold's stylesheet
  holds that day; read it before you write a theme.
- **Check:** `npm view tailwindcss version time.modified`, and the stylesheet of a fresh scaffold.

### shadcn/ui on the UI SDK base, and the UI SDK

- **For:** every component. shadcn adds a component as a source file in `src/components/ui/`; on
  the `ui-sdk` base that file wraps a UI SDK component and styles it with Tailwind.
- **Why:** the owner chose the UI SDK for behavior (focus, keyboard, the browser's top layer for
  dialogs) and shadcn for a starting look that lives in the repo and can be changed.
- **Set aside:** the Radix base (lembrar's older components use it; xcats is all UI SDK and is the
  model); any other component library; a hand-made `role="dialog"` or `role="switch"`; `sonner`
  (it does not exist for this base: use `toast`).
- **Moving, fast:** the UI SDK is a beta that ships about once a week (beta.24 on 3 December
  2026, beta.25 on 10 December, beta.26 on 18 December). Pin both packages exactly, and when you
  upgrade, read the release notes inside the package and open every sheet and dialog once
  ([sheets-and-dialogs.md](sheets-and-dialogs.md)).
- **The command:** `pnpm dlx shadcn@latest init -t start -b ui-sdk -p nova -n <name> --no-monorepo
  --no-rtl --no-pointer -y`. The preset is `nova` (the style it writes is `ui-sdk-nova`). Never
  pass `-d`: it means the Next.js template on another base. Add a component later with
  `pnpm exec shadcn add <name>`, and look before you overwrite one that has local changes.
- **Adding a component that needs one you have** (the alert dialog needs the button) stops at a
  question, "The file button.tsx already exists. Would you like to overwrite?", and `-y` does
  not answer it. An agent without a terminal waits there for good, or, with the input closed,
  gets exit 0 and no new file. Answer no through a pipe:
  `printf 'n\n' | pnpm exec shadcn add <name> -y`. Never `-o`: it overwrites the local changes.
- **A generated component does not pass the app's lint as it comes.** Run on 30 December 2026:
  `alert-dialog`, `dialog`, `label` and `toast`, fresh, gave 7 errors (a `let` and five
  reassignments in `toast.tsx`, `noLabelWithoutControl` in `label.tsx`) and 4 fixable warnings,
  and the i18n lint finds the English "Close" in two of them. The reference's copies carry the
  fixes with the other local changes. To find them all for one component: generate it, run
  `pnpm format`, and `diff` it against the reference's file. The diff is the list;
  [sheets-and-dialogs.md](sheets-and-dialogs.md), "Local changes to generated components", has
  it for all twelve, with the reason for each.
- **Set in `components.json`:** `"utils": "cn"`, so components import `cn` from the package and
  no `src/lib/utils.ts` file exists only to re-export it.
- **Check:** `npm view @ui-sdk/react version dist-tags time.modified`, and
  `pnpm dlx shadcn@latest init --help` for the templates, bases and flags.

### vaul

- **For:** every drawer and bottom sheet, through one wrapper
  (`reference/src/components/ui/drawer.tsx`) that puts vaul in the browser's top layer so it stacks
  with UI SDK dialogs.
- **Why:** the owner asked for it by name four times, first on 12 December 2026 to replace the
  UI SDK drawer xcats then had, and again for the update sheet. No reason was recorded.
- **Set aside, for now:** the UI SDK's own drawer, which shadcn's `drawer` for this base wraps.
  When the owner chose vaul the app was on beta.24. The drawer in beta.26 has swipe to dismiss,
  snap points and nested stacks, most of its iOS fixes came in beta.25 and beta.26, and it needs
  no top-layer wrapper. **Nobody has compared the two on an iPhone.**
- **Moving, or rather not:** vaul's last release was 1.1.2 on 14 December 2024, and its README
  says the repository is not maintained. It works with React 19 today. If it breaks, the UI SDK
  drawer is the way out, and that is a decision for the owner: put it to them with both options
  built on the dev tools page.
- **Check:** `npm view vaul version time.modified`

### i18next

- **For:** the i18n foundation: one language loaded before the app renders, the others as lazy
  chunks ([i18n.md](i18n.md)).
- **Why:** adding languages to xcats after the fact took eleven pull requests. The foundation goes
  in at the start, even with English only.
- **Parts:** `i18next` and `react-i18next`; `i18next-browser-languagedetector` (the first
  language); `i18next-resources-to-backend` (lazy loading); `i18next-cli` (finds texts that are
  not translated, in `pnpm i18n:check`).
- **Moving:** `i18next-cli` releases often (1.100.1 came three days after 1.100.0). It brings
  `@swc/core`, which needs a build decision (`false`).
- **Check:** `npm view i18next-cli version time.modified`, then `pnpm i18n:check`.

### Biome

- **For:** `pnpm lint` and `pnpm format:check`, which also checks import order. It also formats
  Markdown and JSON and lints SVG. Three GritQL plugins in `reference/biome-plugins/` hold rules
  Biome has no setting for ([code-style.md](code-style.md)).
- **Why:** one fast tool, and plugins that can hold the owner's own rules. xcats added it late
  (PR #35) and the cleanup touched 366 files; a new app adds it before the first feature.
- **Set aside:** ESLint and Prettier, which the scaffold installs. Remove them with their config
  files.
- **Moving:** a patch release every one to two weeks. `linter.rules.recommended` is deprecated in
  favor of `linter.rules.preset`. After an upgrade, `biome.json`'s `$schema` must name the new
  version.
- **Check:** `npm view @biomejs/biome version`, and
  `node_modules/@biomejs/biome/configuration_schema.json` for the option names.

### Vitest

- **For:** unit tests of plain functions, in Node.
- **Set aside:** jsdom and Testing Library. Logic is written as plain functions so that it needs
  neither, and what needs a browser is checked in a real one (Playwright).
- **Moving:** Vitest 5 changed habits an agent may bring: `clearMocks` is on by default, an
  assertion promise that is not awaited fails the test, and `vi.mock` must be at the top level.
- **Know this:** `vitest run` with no test file exits 1. Add Vitest with the first tests, not
  before.
- **Check:** `npm view vitest version`, and
  `gh api repos/vitest-dev/vitest/contents/docs/guide/migration/index.md -H "Accept: application/vnd.github.raw"`

### `workbox-build`

- **For:** a script that runs after `vite build` and writes `dist/client/sw.js` with the list of
  files to keep offline ([pwa.md](pwa.md)).
- **Why a script:** the prerendered `index.html` is written after both Vite builds finish, so only
  a step that runs afterward sees the whole site.
- **Set aside:** `vite-plugin-pwa`. It writes no worker in a TanStack Start build. Its issue #902
  and TanStack/router issue #4988 were both still open on 30 December 2026. Also set aside:
  `workbox-window` in the app. It stops announcing updates after the first one in a page that has
  been open over a minute (xcats PR #81); the app listens to the browser's own events
  ([updates.md](updates.md)).
- **Moving:** slowly. 7.4.1 was a maintenance release.
- **Check:** `gh issue view 902 --repo vite-pwa/vite-plugin-pwa --json state,updatedAt,title` and
  `gh issue view 4988 --repo TanStack/router --json state,updatedAt,title`. If both are closed,
  read how before you change anything.

### Playwright

- **For:** `pnpm check:updates` (a real update, offline use) and `pnpm perf` (the performance
  gate). Not for unit tests.
- **Why only Chromium:** Playwright supports service workers in Chromium-based browsers only. So
  nothing here proves behavior in Safari; say so in a report.
- **Setup:** `pnpm exec playwright install chromium`, once per machine and after each Playwright
  upgrade. The browsers go into one cache for the user (`~/.cache/ms-playwright` on Linux), which
  every project on the machine shares. `pnpm exec playwright install --dry-run chromium` prints
  what an install would fetch and where, and changes nothing. A trial port saw an install remove
  two older builds from that cache; if another project's Playwright then cannot start its
  browser, run that project's own install.
- **Check:** `gh api repos/microsoft/playwright/contents/docs/src/service-workers-js-python.md -H
  "Accept: application/vnd.github.raw" | head`. Its first lines say whether that is still true.

### `tsx`

- **For:** running `scripts/**/*.ts` (the service worker build, releases, the checks).
- **Set aside:** Node's own type stripping (`node script.ts`). It ignores `tsconfig.json`, so the
  `@/` alias does not work, and it does not run `.tsx`. The scripts import app modules.
- **In CI, call it as `node_modules/.bin/tsx`** when a step reads the script's output. Run through
  `pnpm`, a line pnpm prints itself can end up in what the step reads
  ([ci-and-deploy.md](ci-and-deploy.md)).

### Wrangler and Cloudflare Pages

- **For:** the host. Pages serves the files in `dist/client` and answers an unknown path with
  `index.html`, which is all a static SPA needs. Wrangler is a dev dependency: it uploads the
  build from the deploy workflow, and locally it serves the build the way Pages does:

  ```sh
  pnpm build
  pnpm exec wrangler pages dev dist/client --port <a free port>
  ```

  Run on 30 December 2026 against a fresh scaffold: `/` and an unknown path both answered 200 with
  the shell. The reference's `preview` script is this command with the `_headers` file copied in
  first ([ci-and-deploy.md](ci-and-deploy.md), "See it locally the way Pages serves it").
- **Why a dev dependency:** the deploy action uses the Wrangler it finds. Without one it installs
  its own with pnpm, and pnpm refuses `workerd`'s install script. That was the fourteen failed
  deploys.
- **Set aside:** a global Wrangler installed with npm in CI (lembrar's way); previews for pull
  requests (the owner's decision: deploy only when a merge to `main` makes a release); a
  `404.html` (its presence turns the fallback off, so the deploy workflow stops if one exists).
- **Moving, and the owner's call:** Cloudflare's docs now send new projects to Workers static
  assets instead of Pages. Pages still works, all `wrangler pages` commands exist, and no end date
  was found. The move would be small (an `assets` block in a Wrangler config with
  `not_found_handling: "single-page-application"`, `wrangler deploy`, another token permission),
  and **none of it was tried**. Two things would need a new test: the token permission, and whether
  `/index.html` is redirected to `/`, which the service worker's fallback depends on. Do not move
  an app on your own; put it to the owner.
- **Do not adopt the `cf` CLI.** Wrangler prints a banner that recommends it, and the banner
  itself says installing it needs the user's approval. `WRANGLER_HIDE_BANNER=true` hides it.
- **Check:** `npm view wrangler version time.modified`, `pnpm exec wrangler pages deploy --help`,
  and `gh api repos/cloudflare/cloudflare-docs/contents/src/content/docs/pages/index.mdx -H
  "Accept: application/vnd.github.raw" | head` for what Cloudflare says about Pages today.

### GitHub Actions

- **For:** `ci.yml` (the checks, on every pull request and on `main`) and `deploy.yml` (release,
  then deploy, on `main`) ([ci-and-deploy.md](ci-and-deploy.md)).
- **Verified:** the majors are current (`actions/checkout` v7.0.1, `actions/setup-node` v7.2.0,
  `pnpm/action-setup` v6.1.1, `cloudflare/wrangler-action` v4.1.3). **Neither workflow has run on
  GitHub.** What is unproven: the triggers and `${{ }}` expressions, `pnpm/action-setup@v6` with
  `cache: true`, `setup-node@v7` reading `.node-version`, the deploy action using the local
  Wrangler, and the workflow's token pushing the release commit to `main`.
- **Order matters:** `pnpm/action-setup` comes before `actions/setup-node`.
- **Check:** `gh release list --repo actions/checkout --limit 1`, and the same for
  `actions/setup-node`, `pnpm/action-setup` and `cloudflare/wrangler-action`. Then watch the first
  real run of each workflow in a new app.

## What the scaffold gave

A record to compare a fresh scaffold with ([maintaining.md](maintaining.md)). The command was
`pnpm dlx shadcn@latest init -t start -b ui-sdk -p nova -n foo --no-monorepo --no-rtl --no-pointer
-y`, run with `shadcn` 4.24.1 on 29 and 30 December 2026. Both runs gave the same.

It made a folder `foo` with its own git repository and one commit, "feat: initial commit".

`package.json`, with no `version` and no `packageManager`:

```json
{
  "scripts": {
    "dev": "vite dev --port 3000",
    "generate-routes": "tsr generate",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint",
    "format": "prettier --write \"**/*.{ts,tsx,js,jsx}\"",
    "check": "prettier --check \"**/*.{ts,tsx,js,jsx}\"",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@fontsource-variable/geist": "^6.0.1",
    "@tailwindcss/vite": "^4",
    "@tanstack/react-devtools": "latest",
    "@tanstack/react-router": "latest",
    "@tanstack/react-router-devtools": "latest",
    "@tanstack/react-start": "latest",
    "@ui-sdk/core": "0.1.0-beta.26",
    "@ui-sdk/react": "0.1.0-beta.26",
    "class-variance-authority": "^0.7.1",
    "cn": "^0.5.2",
    "lucide-react": "^1.96.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "shadcn": "^4.24.1",
    "tailwindcss": "^4",
    "tw-animate-css": "^1.5.0"
  },
  "devDependencies": {
    "@tanstack/devtools-vite": "latest",
    "@tanstack/eslint-config": "latest",
    "@tanstack/router-cli": "^1.167.45",
    "@types/node": "^22",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "@vitejs/plugin-react": "^6",
    "eslint": "^10",
    "prettier": "^3.10.3",
    "prettier-plugin-tailwindcss": "^0.8.1",
    "typescript": "^6.0.2",
    "vite": "^8"
  }
}
```

The files, apart from `package.json` and the lockfile:

```
.cta.json  .gitignore  .npmrc  .prettierignore  .prettierrc  README.md  components.json
eslint.config.js  pnpm-workspace.yaml  tsconfig.json  tsr.config.json  vite.config.ts
public/favicon.ico  public/manifest.json  public/robots.txt
src/components/ui/button.tsx  src/lib/utils.ts  src/logo.svg  src/routeTree.gen.ts
src/router.tsx  src/routes/__root.tsx  src/routes/index.tsx  src/styles.css
```

What is in them that the tidy-up changes:

| File | What it held |
| --- | --- |
| `.npmrc` | `legacy-peer-deps=true` |
| `pnpm-workspace.yaml` | `allowBuilds`: `esbuild: true`, `lightningcss: true`, `unrs-resolver: true`, `msw: false` |
| `components.json` | `"style": "ui-sdk-nova"`, `"css": "src/styles.css"`, `"utils": "@/lib/utils"` |
| `vite.config.ts` | `plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact()]` and `resolve: { tsconfigPaths: true }`. No SPA mode |
| `src/routes/__root.tsx` | The TanStack devtools in the body; the title "TanStack Start Starter" |
| `src/lib/utils.ts` | `export { cn } from "cn"`. Nothing imports it: `button.tsx` imports `cn` from the package |
| `tsconfig.json` | `lib` ES2022, `types: ["vite/client"]`, `verbatimModuleSyntax: true`, `paths` with no `baseUrl`; `include` names `eslint.config.js` and `prettier.config.js` |

After each install pnpm printed "Agent skills awaiting approval: @tanstack/react-router,
@tanstack/react-start, @ui-sdk/core."

## What is moving

The short list to look at first when something does not match a guide.

| What | State on 30 December 2026 | What to do |
| --- | --- | --- |
| UI SDK | A beta, about one release a week. `latest` is 0.1.0-beta.26 | Pin exactly. Read the docs in the package. Re-test sheets and dialogs after an upgrade |
| Node | 26 is the Active LTS; the apps run 24. 26 was not verified here | Use the owner's major. Moving is their call |
| Cloudflare | New projects are pointed to Workers static assets | Stay on Pages until the owner decides |
| vaul | No release since December 2024; marked unmaintained | Keep it behind the one wrapper, so it can be replaced in one file |
| The scaffold | It ships ESLint, Prettier, devtools, TypeScript 6 and `"latest"` ranges | Tidy it ([start-a-new-app.md](start-a-new-app.md)). Expect the list to change |
| pnpm | 12.31.0 is out; 12.15.0 is pinned. `approve-builds` writes its decisions under `permissions`, the scaffold under `allowBuilds` | Both forms work in one file on 12.15.0, and the reference has both. Leave each decision where pnpm or the scaffold wrote it |
| The registry | In one day: `lucide-react` 1.97.0, `i18next-cli` 1.100.1, `tsx` 4.23.18 | Expected. Take what pnpm allows |

## What was run

So that "verified" has a meaning:

- **The reference app, 30 December 2026.** With `node_modules` and `dist` removed, a clean
  `pnpm install --frozen-lockfile` on Node 24.22.1 with pnpm 12.15.0, then `pnpm lint`,
  `pnpm format:check`, `pnpm typecheck`, `pnpm i18n:check`, `pnpm test` (287 tests in 37 files,
  and one that runs only once the draft language is ready), `pnpm build` (no warning) and
  `pnpm check:updates` (13 of 13 scenarios, in Chromium). All passed. It was looked at in headless
  Chromium at 375px and 1280px, in light and in dark.
- **The same in a repository of its own.** The committed `reference/` folder was made a scratch
  git repository with a bare origin and the tag `v0.1.0`. The list above passed there too, with
  `pnpm release:check`, `pnpm perf` against the app as it stood before the final review (five
  timings, none slower, no warning) and `pnpm perf:verify`.
- **The release and deploy steps.** The release script and the four multi-line shell steps of
  `deploy.yml` ran in scratch git repositories with a bare origin. A release was rehearsed there
  by hand as well: a branch without notes is refused, a merge with a "New" note becomes 0.2.0 and
  is tagged and pushed, the next run finds nothing to release, a change to the docs alone
  releases nothing, a change to the `build` script alone is a patch, and a version set by hand
  stops the script. The one-line steps (the install and the build) and the actions did not run
  as workflow steps. The build was served with `wrangler pages dev` and used offline.
- **A fresh scaffold, 29 and 30 December 2026.** The command and the whole tidy-up in
  [start-a-new-app.md](start-a-new-app.md) ran in order in an empty folder: scaffold, removals,
  real version ranges, TypeScript 7, SPA mode, `tsc --noEmit`, `pnpm build`, Biome with the
  reference rules, Wrangler with its build decision, and `wrangler pages dev`.

Not run, by anyone: a workflow on GitHub, a deploy to Cloudflare, anything on a real iPhone or
Android phone, Node 26, Safari of any kind, and a screen reader. [maintaining.md](maintaining.md)
keeps this list.

## Check this next time

Run these before you trust this guide again, and always before starting a new app after a few
months. Each was run on 30 December 2026.

```sh
# what is current
npm view @tanstack/react-start version time.modified
npm view @ui-sdk/react version dist-tags time.modified
npm view typescript version dist-tags
npm view vite version dist-tags
npm view @biomejs/biome version
npm view pnpm version dist-tags
npm view vaul version time.modified
npm view wrangler version time.modified

# what the scaffold command accepts today
pnpm dlx shadcn@latest init --help

# Node's release schedule
gh api repos/nodejs/Release/contents/schedule.json -H "Accept: application/vnd.github.raw"

# is vite-plugin-pwa still unable to write a worker in a Start build?
gh issue view 902 --repo vite-pwa/vite-plugin-pwa --json state,updatedAt,title
gh issue view 4988 --repo TanStack/router --json state,updatedAt,title

# what Cloudflare says about Pages for new projects
gh api repos/cloudflare/cloudflare-docs/contents/src/content/docs/pages/index.mdx \
  -H "Accept: application/vnd.github.raw" | head

# the action majors
gh release list --repo actions/checkout --limit 1
gh release list --repo actions/setup-node --limit 1
gh release list --repo pnpm/action-setup --limit 1
gh release list --repo cloudflare/wrangler-action --limit 1
```

The strongest check is a fresh scaffold in an empty folder under `/tmp`, compared with what
[start-a-new-app.md](start-a-new-app.md) says it contains. [maintaining.md](maintaining.md) has
the steps.

## Where it came from

- The stack is the one both apps ended on: lembrar (TanStack Start first, `workbox-build` script,
  Pages) and xcats (shadcn on the UI SDK base, vaul, Biome with GritQL rules, releases, the
  performance gate). Where they differed, xcats is the model.
- Wrangler as a dev dependency and the `workerd` decision: xcats, after fourteen failed deploys.
- The versions: the reference app's lockfile as installed and checked on 29 December 2026.
- The pnpm rules, the scaffold's contents and the "moving" list: a tooling survey on 29 December
  2026, and a second scaffold run on 29 and 30 December.

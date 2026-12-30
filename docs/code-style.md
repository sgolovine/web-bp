# Code style

Paths in this guide are under `reference/` unless they start with `docs/`.

## What it is and when you need it

The owner's rules for how code is written and where files go, which of them the linter holds, which
only `AGENTS.md` can hold, and how tests are laid out.

Read it when you:

- set up lint and formatting in a new app;
- write or review any code in one of the owner's apps;
- meet a lint error from a rule you have not seen (`lint/plugin/no-reassignment`);
- need to break a rule and want to know how that is done.

Most of these rules were dictated by the owner, in their own words, in two sittings. They are not
suggestions. The owner also said where a rule goes: **in the linter when the linter can check it, in
`AGENTS.md` when it can't.** A rule that lives nowhere gets broken by the next agent, and the owner
has to say it again.

## The rules

Each rule says who holds it: **lint** (it fails `pnpm lint`), **part lint** (lint catches some of
it), or **`AGENTS.md`** (only you hold it).

### Names and files

- **File names are kebab-case**: `item-detail.tsx`, `use-leave.ts`. *Lint:*
  `useFilenamingConvention`. One form for every file means nobody has to guess or look. Route files
  in `src/routes/` are exempt, because TanStack Router gives their names meaning (`__root.tsx`,
  `items_.$itemId.tsx`); so is the generated `src/routeTree.gen.ts`, which lint skips.
- **No single-letter names. Names say what the thing is**: `item`, `index`, `event`, not `i`, `e`.
  *Part lint:* `useNamingConvention` checks variables, parameters and catch bindings for length,
  and nothing else. It does not see a short name taken by shorthand destructuring
  (`const { x, y } = point`), a one-letter type parameter (`<T>`), or the name of a function, a
  type, a class or an import namespace (`import * as z`): a file with one of each passed on 30
  December 2026. No tool checks that a name is descriptive. It does see a renamed property
  (`{ x: l }`) and an array pattern (`[p, q]`). Name what it misses too: rename on the way out
  (`const { x: left, y: top } = point`) and give a type parameter a word (`<Result>` in
  `scripts/perf/lock.ts`). The app's `AGENTS.md` says this in its naming rule, because lint
  passing does not. The two allowed short names are `_` for an unused parameter and `t` for
  i18next's translate function.

### Statements

- **Braces on every `if`, `else` and loop**, also around a single `return`. *Lint:*
  `useBlockStatements`. A line added later can't fall outside the condition, and every branch looks
  the same.

  ```ts
  // Don't
  if (!item) return null;

  // Do
  if (!item) {
    return null;
  }
  ```

- **Only `const`.** No `let`, no `var`. *Lint:* `useConst`, `noVar` and the plugin `no-let.grit`. A
  name then means one value for its whole life, so a reader never has to track what it holds now.
- **No reassignment.** Not `x = x + 1`, `total += price`, `count++`, `half /= 2`, and not
  `object.key = value` or `list[index] = value`. Declare a new const and spell out the arithmetic:
  `const next = count + 1`. *Lint:* the plugin `no-reassignment.grit` flags every assignment;
  `noParameterAssign`, `noAssignInExpressions` and `noIncrementDecrement` cover the rest. The
  owner's reason for the compound operators: typed out, the arithmetic is easier to follow.
- **No nested ternaries.** *Part lint:* `noNestedTernary`. Use a lookup table, an array index, or a
  small function with early returns. The owner's example of what not to write was a six-level
  ternary. Lint does not measure nested `if`s; the rule is about deep nesting of any kind.
- **Prefer immutable code.** *`AGENTS.md`*, beyond what the assignment rule catches. Build a new
  object or array: `{ ...object, key: value }`, `map`, `filter`, `flatMap`, `reduce`, `toSorted`,
  `with`. Avoid `push`, `splice`, in-place `sort` and `Object.assign` onto an existing object. React
  compares by identity, saves are built as "the next one" (see
  [state-and-storage.md](state-and-storage.md)), and a value that never changes can be passed
  anywhere.

### Where things go

- **Helpers, types and constants live in their own `util/`, `types/` and `const/` folders**, one
  file per topic, beside the code that uses them. *`AGENTS.md`.* A file's one main function and a
  component's own props type stay with it; a small private helper used by one file stays in that
  file. The reader then knows where a type or a table is without searching, and a constant can be
  imported without pulling in a component. A small area that would have one file in each folder
  has the three files instead: `util.ts`, `types.ts` and `const.ts`, as in `src/update/` and in
  each folder under `scripts/`.
- **Tests go in a `__tests__` folder beside the code**, never next to the file:
  `src/store/__tests__/items.test.ts` tests `src/store/items.ts`. *Lint:* an override forbids
  importing `vitest` from a test file outside `__tests__`. Source folders then list only source.
- **Every stylesheet is in `src/css/`.** *Lint:* the plugin `css-in-src-css.grit`. The order of
  preference (Tailwind, then a CSS module, then plain CSS) is *`AGENTS.md`*. See
  [styling-and-themes.md](styling-and-themes.md).
- **No file that only re-exports.** Import from the module that defines the thing: `cn` from `'cn'`,
  not through a `src/lib/utils.ts`. *`AGENTS.md`.* An extra hop adds a name to learn and nothing
  else. `shadcn init` creates exactly such a file; `"utils": "cn"` in `components.json` stops it.
- **A file that Node runs writes `.ts` in its relative imports.** That is `vite.config.ts` and
  everything under `scripts/`: `import { SW_OPTIONS } from './const.ts'`. *`AGENTS.md`;*
  `allowImportingTsExtensions` in `tsconfig.json` permits it. Node and Vite's config loader find a
  file by its real name. In xcats `pnpm dev` printed a warning on every start until the config's
  imports had the extension (PR #114), and a command that prints noise is one whose real warning
  nobody reads. Code under `src/` goes through the bundler and writes none.
- **Import what you use; do not pass it in so a test can swap it.** No `deps` object, no context, no
  factory and no extra parameter whose only reason is testing. A test that must not reach a real
  module replaces it with `vi.mock`. *`AGENTS.md`.* The owner had such a layer removed as more
  complicated than it was worth: it doubles every signature to serve the tests. Two things are not
  modules and may be parameters: a value like the time or a new id, and a browser object a test
  must replace. See "Tests" below.

### Writing

- **A comment says why**, in a line, where the code does not show it: a browser quirk, a rule of the
  framework, the reason for an order. Not what the next line does, and not what the code used to do.
  The reference app's code is meant to be read by the next agent; its comments are where the reasons
  in these guides live day to day.
- **American English** in every text a user reads, in comments and in docs.
- **Formatting is not a choice.** Two spaces, 100 columns, single quotes: `pnpm format` writes it
  and `pnpm format:check` fails on a difference. The order of imports is part of it: the same two
  commands sort them and fail when they are not sorted.

### Breaking a rule

- **On a hot path or an imperative browser API, keep the plain line and suppress the one rule on
  that line, with the reason:**

  ```ts
  // biome-ignore lint/plugin/no-reassignment: the one flag of this module, set once for the page session
  session.requested = true;
  ```

  The reason is required and must say why here, not "needed". A suppression without one is a defect.
  Never turn a rule off in `biome.json` to get past it, and never widen an override.
- **Try the rule first.** Most code has a clean form under it (below). A suppression is for the
  cases that do not: a per-pixel loop, an animation frame, a module's one piece of mutable state, an
  API that only takes a write.

## How it works

### Which rule lives where

| Rule | Held by | Not caught |
| --- | --- | --- |
| Kebab-case file names | `style/useFilenamingConvention` | Nothing |
| No single-letter names | `style/useNamingConvention` with `match` patterns | Short names from shorthand destructuring; type parameters; the names of functions, types, classes and import namespaces; whether a name is descriptive |
| Braces | `style/useBlockStatements` | Nothing |
| Only `const` | `style/useConst`, `suspicious/noVar`, `biome-plugins/no-let.grit` | Nothing |
| No reassignment | `biome-plugins/no-reassignment.grit`, `style/noParameterAssign`, `suspicious/noAssignInExpressions`, `style/noIncrementDecrement` | Nothing |
| No nested ternaries | `style/noNestedTernary` | Deeply nested `if`s |
| Prefer immutable | `AGENTS.md` | `push`, `splice`, in-place `sort`, `Object.assign` |
| `util/`, `types/`, `const/` | `AGENTS.md` | Everything |
| Tests in `__tests__` | An override with `style/noRestrictedImports` on `vitest` | A test file that never imports `vitest` |
| CSS in `src/css/` | `biome-plugins/css-in-src-css.grit` | Nothing known |
| Tailwind, CSS module, plain CSS | `AGENTS.md` | Everything |
| No re-export files | `AGENTS.md` | Everything |
| Import directly, `vi.mock` in tests | `AGENTS.md` | Everything |
| American English | `AGENTS.md` | Everything |

The rows held by `AGENTS.md` are the ones to read your own diff for. Lint passing says nothing about
them.

### The lint setup

`biome.json` is the whole setup; Biome is the linter and the formatter, and there is no ESLint and
no Prettier.

- `linter.rules.preset: "recommended"`, plus the rules in the table as errors.
- Two recommended rules are off: `noNonNullAssertion` and `noDescendingSpecificity`.
- `plugins` lists three GritQL files in `biome-plugins/`. Each is a pattern over Biome's syntax tree
  and a message. `no-reassignment.grit` is a few lines: it matches every `JsAssignmentExpression`.
  That is why it also catches `object.key = value` and `ref.current = value`.
- `files.includes` skips `src/routeTree.gen.ts`. `vcs.useIgnoreFile` makes Biome skip what
  `.gitignore` skips.
- `css.parser.tailwindDirectives: true` lets Biome read `@theme` and `@custom-variant`.
- Two overrides: `src/routes/**` turns the file name rule off; test files outside `__tests__` may
  not import `vitest`.
- `assist.actions.source.organizeImports: "on"` sorts imports. Biome calls this an assist, and only
  `biome check` runs assists: `biome lint` and `biome format` never look at import order. That is
  why the `format` and `format:check` scripts are `biome check` with the linter turned off (see "The
  checks" below).

Biome has no rule for where a file sits. The `__tests__` rule works by a trick worth knowing: it
bans the one import every test file needs, in every test file that is in the wrong place. The
message of that ban tells the agent where to put the file.

Biome also formats Markdown and JSON, and lints SVG. A document or a generated file committed
unformatted fails `pnpm format:check` for everyone after you.

### Writing under the rules

The rules change how ordinary code is written. These are the forms the reference app uses.

| Instead of | Write |
| --- | --- |
| `let total = 0; for (…) total += price` | `const total = prices.reduce((sum, price) => sum + price, 0)` |
| `for (let i = 0; i < n; i++)` | `for (const [index, item] of list.entries())`, or `Array.from({ length }, (_, index) => …)` |
| `list.push(item)` | `[...list, item]` |
| `list.sort(compare)` | `list.toSorted(compare)` |
| `list[index] = value` | `list.with(index, value)` |
| `object.key = value` | `{ ...object, key: value }` |
| `let label; if (a) label = …; else label = …` | A small function with early returns, or a lookup table |
| `a ? b : c ? d : e` | A lookup table, or a function with early returns |
| `count++` | `const next = count + 1` |
| `element.title = text` | `element.setAttribute('title', text)` |
| `element.style.height = value` | `element.style.setProperty('height', value)` |
| `worker.onmessage = handle` | `worker.addEventListener('message', handle)` |
| `ref.current = value` | Keep what changes in state |

`toSorted` and `with` need `"lib": ["ES2023", …]` in `tsconfig.json`. With ES2022 they do not
type-check, and agents fall back to copying and sorting by hand.

A `ref` is the hard case. `ref.current = value` is an assignment, so the rule pushes you to state,
which is usually right in React. Where a ref really is the tool (a timer id, a value an event
listener must read without a re-render), suppress the line with the reason.

A module that needs one piece of mutable state keeps it in one `const` object and suppresses the
write (`src/store/util/persist.ts`). A module that is an external store driven by browser events may
suppress the rule for the whole file with `biome-ignore-all` and a reason (`src/install-prompt.ts`).
Keep both rare. The reference app has 21 suppressions in `src/` and `scripts/` (count them with
`grep -rn biome-ignore src scripts`): twelve for these two rules, four of those in the script
that runs inside the measured page; seven for two accessibility rules; two for effect
dependencies. A one-key `Map` that stands in for a variable is the same write without its
reason: use the object and the suppression.

### Folder layout

```
src/
  routes/           route files, thin: params and search in, one screen component out
  ui/               the shell and the screens
    const/          tables and constants      (sections.ts, media.ts, rules.ts)
    types/          shared types              (app.ts, search.ts)
    util/           standalone helpers        (search.ts, sections.ts)
    __tests__/      tests of the helpers
    use-*.ts        hooks
  store/            saves: one file per save, same four folders
  themes/           one file per theme, same four folders
  i18n/             the language runtime and locales/
  components/ui/    shadcn components, as generated, with local changes commented
  css/              every stylesheet
  update/           the update rules, without React: util.ts, types.ts, const.ts as single files
scripts/<name>/     one folder per script, with its own __tests__ and the same three files
biome-plugins/      the GritQL rules
public/             static files: manifest, icons
```

- **An area's main files sit at its top level**; what they share sits in the three folders. The
  folder names are `util`, `types`, `const`.
- **A test helper lives in `__tests__/util/`** (`src/store/__tests__/util/memory-storage.ts`), so it
  is never taken for app code.
- **There are no `index.ts` files** that collect exports. The one `index.tsx` is a route file.
- **`@/` is `src/`** (`paths` in `tsconfig.json`; Vite and Vitest read it through
  `resolve.tsconfigPaths`). Route files use it; inside an area, relative imports are fine.
- **Routes stay thin.** A route file validates its input and renders one component from `src/ui/`.
  See [app-shell.md](app-shell.md).

### Tests

- **Vitest, in Node.** No jsdom, no Testing Library. Logic is written as plain functions so it can
  be tested as plain functions: stores, validators, helpers that take `t`, theme math, scripts.
- **What is tested is what can break without anyone seeing it:** a loader given a broken save, a
  redirect for an old link, contrast of a theme, the keys of a translation, the icons' sizes. How a
  screen looks is checked in a browser, at 375px and 1280px, in light and in dark.
- **Time, ids and chance are parameters with real defaults,** so a test passes fixed values (see
  [state-and-storage.md](state-and-storage.md)).
- **A module is replaced with `vi.mock`.** The code under test keeps importing it; nothing is
  passed in. The example is `src/ui/__tests__/require-dev-tools.test.ts`: the route guard imports
  the settings store, the test replaces that module with `vi.mock('../../store/settings')` and
  says what `loadSettings` returns in each case with `vi.mocked(loadSettings).mockReturnValue(…)`.
  `src/__tests__/install-prompt.test.ts` does the same with the first-visit check. No other test
  in the reference needs one: the stores are tested through a stubbed `localStorage`, and most
  other code under test takes values.
- **A browser object is replaced in one of two ways.** Where many functions read one global, the
  test stubs it: `vi.stubGlobal('localStorage', …)`, restored with `vi.unstubAllGlobals()`. The
  stores are tested this way. Where one function uses a part of `navigator`, `window` or
  `document`, it takes that part as a parameter with the real object as its default, and the test
  passes a plain object. See the table below.
- **Tests read English**: one setup file starts i18next in English before every test file (see
  [i18n.md](i18n.md)).
- **Where a rule came from a bug, add the test that would have caught it.** The reference's tests
  for moved screens, the manifest and the storage key names exist for this.

The parameter form looks close to what "import directly" forbids, so it was checked against the
source apps as they are today. Each still passes the browser object:

| In the reference | Same code in a source app today |
| --- | --- |
| `requestPersistentStorage(storage = navigator.storage)` in `src/store/util/persist.ts` | lembrar, `src/lib/persist-storage.ts`: the same defaulted parameter |
| `ensureStorage(view)` in `src/store/util/ensure-storage.ts` | xcats, the same file: `ensureStorage(window)` from the root route |
| The `nav`, `doc` and `win` options of `registerServiceWorker` in `src/pwa.ts` | xcats, `src/pwa.ts`: the same three options |
| `deviceOf(… = navigator)`, `isInstalledApp(view = window)` in `src/ui/util/device.ts` | xcats: the same defaults |

So the reference keeps them, and its `AGENTS.md` names the form as accepted for a browser object a
test must replace. What makes it different from a `deps` object: the parameter is typed as the small
part the function uses (`PersistStorage`, `DeviceNavigator`), its default is the real object, and
no caller in the app passes anything else. `ensureStorage` has no default because it defines a
property on what it is given, and the prerender in Node has no `window` to default to.

The owner's rule names modules and was given about a `deps` layer. Nobody asked the owner whether it
covers browser objects; the source apps' code is the evidence here. If the owner says otherwise,
the change is to read the global and stub it in the test.

### The checks

`pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm test` are four of the checks every
app's `AGENTS.md` lists; run all of the list before you call work done. The list in `AGENTS.md` is
also what the owner's merge tooling reads to decide whether a pull request may land, so it must name
every check and match CI. See [ci-and-deploy.md](ci-and-deploy.md).

Biome's three jobs are split over two of those checks:

| Script | Command | Fails on |
| --- | --- | --- |
| `lint` | `biome lint .` | A broken rule |
| `format:check` | `biome check --linter-enabled=false .` | Formatting, and imports out of order |
| `format` | `biome check --write --linter-enabled=false .` | Nothing: it fixes what `format:check` finds |
| `check` | `biome check .` | All three at once; a shortcut, not a listed check |

Import order sits with formatting because both have one right answer that a command can write.
`pnpm format` never applies a lint fix: a fix that changes what code does must be read by whoever
makes it. `scripts/release/release.ts` calls `biome format` directly, on a JSON file and a Markdown
file, where there are no imports to sort.

### Set it up in a new app

1. `pnpm add -D -E @biomejs/biome`. The `-E` pins the exact version: a patch release can add a rule
   to the recommended preset and fail CI on code nobody changed. The same version is in the
   `$schema` line of `biome.json`.
2. Take `biome.json` from `reference/biome.json` and the three `.grit` files from
   `reference/biome-plugins/`, as they are, and set `$schema` to the Biome version you installed.
   These four are rules files with nothing of the app in them, and
   [start-a-new-app.md](start-a-new-app.md) names them, under "The one rule", as files to take as
   they are. Then check each option name against
   `node_modules/@biomejs/biome/configuration_schema.json` for the version you installed.
3. Add the four scripts from the table in "The checks" above. Copy the commands exactly:
   `format:check` as plain `biome format .` does not check import order.
4. Do this **in the first commit, before any feature code.** Then prove each rule fires: write one
   line that breaks it, see the error, delete the line. A plugin that silently matches nothing looks
   the same as clean code. Do the same for import order: swap two imports and see `pnpm
   format:check` fail.
5. Write the rules lint can't hold into the app's `AGENTS.md`, each with its reason. The reference's
   `AGENTS.md` is the model.

### What is load-bearing

| Detail | Why it must stay |
| --- | --- |
| Biome pinned exactly, same version in `$schema` | A new patch can fail CI; a mismatch makes the editor and the CLI disagree. |
| `!src/routeTree.gen.ts` in `files.includes` | The file is generated and breaks every rule. |
| The `src/routes/**` override for file names | The router's file names are not kebab-case and can't be. |
| `(?:\?url)?` in `css-in-src-css.grit` | The root route imports the stylesheet with `?url`. Without this the rule misses the one import that matters most. |
| The `t` exception in the naming pattern | i18next's function is named `t` everywhere, including in its own docs and types. |
| `"lib": ["ES2023", …]` in `tsconfig.json` | `toSorted`, `toReversed` and `with` exist only from ES2023. |
| The reason after every `biome-ignore` | It is the record of why the rule gave way. Biome rejects a suppression that has no colon and reason after the rule's name. |
| `biome check --linter-enabled=false` in `format` and `format:check` | `biome format` does not sort or check imports. With it, no listed check and no CI step fails on unsorted imports. |

Free to change: line width, quote style and indent, if the owner asks; which recommended rules are
off; how areas under `src/` are named.

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| File | Take it | What it holds |
| --- | --- | --- |
| `biome.json` | Changed: `$schema`, to the Biome version you installed | Rules, formatter, overrides, plugins |
| `biome-plugins/no-let.grit`, `biome-plugins/no-reassignment.grit`, `biome-plugins/css-in-src-css.grit` | As it is | The three custom rules |
| `AGENTS.md` | As a model | The rules as a new app's agents read them; "Code style" and "Imports" are the sections for this guide |
| `CLAUDE.md` | As it is | The one line that loads `AGENTS.md` |
| `tsconfig.json` | Not taken: the scaffold wrote yours | `lib`, `types`, `paths`, `verbatimModuleSyntax` |
| `.gitignore` | Not taken: the scaffold wrote yours | What the steps add to it: `.wrangler`, `perf-results` |
| `vitest.config.ts` | As it is | Tests in Node, the English setup file |
| `package.json` | Not taken: pnpm writes yours | The `lint`, `format`, `format:check`, `check`, `typecheck`, `test` scripts |
| `components.json` | Not taken: the scaffold wrote yours | `"utils": "cn"`, so shadcn writes no re-export file |
| `src/store/util/persist.ts`, `src/install-prompt.ts` | As it is | A line-level and a file-level suppression, each with its reason |
| The folders `src/store` and `src/ui` | Each file by its own guide | The folder layout in use |
| The folder `src/store/__tests__` | Each file by `state-and-storage.md` | Tests in the house style, with a helper in `__tests__/util/` |
| `src/ui/__tests__/require-dev-tools.test.ts` | As it is | A module replaced with `vi.mock` |

## What broke before

- **Rules given late cost a rewrite.** xcats got these rules when the app was already built. The
  cleanup (xcats PR #35) changed 366 files and fixed about 2,900 violations: about 1,930
  single-letter names, 740 `let`s and reassignments, 178 `++` or `--`, 39 nested ternaries. Rule
  now: lint from the first commit.
- **The cleanup made every open pull request conflict.** It renamed 102 files and reformatted the
  rest while other branches were open. Rule now: the formatter is on before there is anything to
  reformat. If a repo ever needs a sweep, land it when nothing else is open.
- **An immutable rewrite of a hot loop ran 25% slower.** It was reverted to the plain loop with a
  suppression. Rule now: the exception policy above. About 90 suppressions stayed in xcats, mostly
  in drawing and animation code; a plain app should need very few.
- **`toSorted` and `with` did not type-check.** xcats' `tsconfig.json` had `lib` at ES2022 while its
  `AGENTS.md` recommended those methods. Rule now: ES2023.
- **The file name rule met the router.** `__root.tsx` needed an exception, the generated route tree
  had to be skipped, and a catch-all `$.tsx` route was avoided. Rule now: the override covers
  `src/routes/**`, and unknown paths are handled without a `$` route (see
  [app-shell.md](app-shell.md)).
- **The CSS rule missed `?url` imports.** Fixed in the reference's plugin.
- **A style rule with no linter was not followed.** lembrar wrote the braces rule into `AGENTS.md`
  and had no linter. Some of its code still breaks the rule, and most of its older tests never moved
  into `__tests__`. Rule now: what can be checked is checked.
- **A re-export file kept coming back.** `shadcn init` generates `src/lib/utils.ts`. xcats deleted
  it, but `components.json` still pointed at it, so the next `shadcn add` could write it again. Rule
  now: `"utils": "cn"` in `components.json`.
- **A whole-repo format touched files the task did not.** In at least four xcats threads `biome
  --write` reformatted unrelated files, because files on `main` were already off-format. And one
  unformatted Markdown file on `main` failed the format check of every pull request. Rule now:
  `format:check` in CI from the first commit, so `main` is always clean and `pnpm format` changes
  only what you touched. If it changes more, stop and report it; do not commit the noise into your
  change.
- **Imports were sorted by a setting that no check ran.** The reference app had `organizeImports`
  on, and `lint` and `format:check` as `biome lint .` and `biome format .`. Neither runs an assist,
  so a file with unsorted imports passed every listed check and CI. Rule now: `format:check` is
  `biome check` without the linter, and a new setting is proved with a file that breaks it.
- **Thirty lint warnings that everyone ignored.** xcats let warnings stand, and each pull request
  quoted "the same warnings as `main`". Rule now: a new app starts at zero warnings and stays there.
  Fix the cause or suppress the line with a reason.

## What to re-check because tools change

- **Biome releases a patch every week or two.** Before you write a config: `npm view @biomejs/biome
  version`, then read `node_modules/@biomejs/biome/configuration_schema.json` for the option names.
  Recent renames: `linter.rules.recommended` became `linter.rules.preset`. After an upgrade run
  `pnpm exec biome migrate --write`, which also updates `$schema`.
- **Rule names and groups move.** A rule can change group between releases (`style`, `suspicious`,
  `complexity`), and a config that names the old group fails to load. The error says which key; fix
  the group, do not delete the rule.
- **GritQL plugins match Biome's own syntax tree names** (`JsAssignmentExpression`,
  `JsModuleSource`), not ESLint's. They can change with a major version. After an upgrade, repeat
  step 4 of the setup: break each rule once and see it fire.
- **Which Biome command runs the import sorter.** In 2.6 only `biome check` does, and
  `--linter-enabled=false` is the flag that leaves the linter out (`pnpm exec biome check --help`).
  After an upgrade, swap two imports in any file and see `pnpm format:check` fail and `pnpm format`
  put them back.
- **New built-in rules may replace a plugin.** Search the schema for a rule that bans `let` or
  assignment outright before you copy the plugins. A built-in rule gives better messages and editor
  fixes.
- **Biome has Tailwind rules** (class sorting, conflicting classes) that neither source app turned
  on. Look at what the installed version offers; propose them to the owner as a separate change,
  since sorting rewrites every component.
- **TypeScript.** `verbatimModuleSyntax: true` in the reference means a type must be imported with
  `import type`. TanStack's docs have warned against the option for apps with server code; these
  apps are static and have none. If the framework's scaffold changes its default, read why before
  you follow it. `tsc` in TypeScript 7 rejects `baseUrl`; `paths` works without it.
- **Vitest.** Version 5 requires `vi.mock` at the top level of the file, turns `clearMocks` on by
  default, and fails a test whose assertion promise is not awaited. Read `docs/guide/migration` in
  the Vitest repo when you upgrade.

## Where it came from

- The owner dictated the core list for xcats on 9 December, with the instruction to enforce each
  rule in Biome where possible and in `AGENTS.md` otherwise: kebab-case files, no single-letter
  names, `const` only, no compound assignment, no reassignment, no deeply nested conditionals,
  immutable by preference, no writes to object keys, separate utils, types and constants, tests in
  `__tests__`. A minute later: all CSS in `src/css`, and the order Tailwind, CSS modules, plain CSS.
  The day before: no re-export files. xcats PR #35 built the lint setup.
- The owner dictated braces, the `__tests__` folder, the three folders and "import dependencies
  directly" for lembrar on 1 December, and said they meant them for their other code too.
- Where the two differ, xcats' form was taken: the folder names `util`, `types`, `const` (lembrar:
  `utils`, `constants`).
- Taken from lembrar and added to xcats' lint: braces as a lint error. xcats had no such rule and
  some of its code breaks it.
- Wider than xcats: the file name override covers all of `src/routes/` (xcats excepted one file),
  and the CSS plugin matches `?url`.
- One earlier request points the other way: on 8 December the owner asked for an `index.ts` as one
  module's public entry, and the same day banned files that only re-export. xcats kept that one
  `index.ts` as a named exception and the owner never ruled on it. The reference has none. If a
  module in your app seems to want one, ask.
- The exception policy (suppress one rule, with a reason, on a hot path or an imperative API) was
  written by an agent during the xcats cleanup. The owner saw it and neither approved nor rejected
  it. Treat it as the working rule, and keep suppressions few enough that each could be defended.

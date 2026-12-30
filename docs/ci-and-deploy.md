# CI and deploy

## What it is and when you need it

Two GitHub Actions workflows and one hosting project.

- **`ci.yml`** runs the checks on every pull request and on `main`.
- **`deploy.yml`** runs on every push to `main`. It makes a release of what was merged, and when
  there is one, builds the site and uploads it to Cloudflare Pages.
- **Cloudflare Pages** serves the files. There is no server of ours. A small `_headers` file tells
  Pages how each kind of file may be cached.

Read this when you set up CI and deploys for a new app, when the owner asks why builds or deploys
are failing, when a merge did not deploy, when you change a step of a workflow or add a check, and
when you change how files are cached.

The release that the deploy workflow makes is explained in `releases-and-changelogs.md`. What the
installed app does with a new deploy is in `updates.md`.

**Do the setup outside the repository first.** The deploy needs a hosting project, two secrets, one
variable and one git tag that no pull request can create. Both source apps merged the workflow
before those existed, and both got a wall of failed runs: 18 in lembrar, where the owner asked twice
why builds were failing, and 14 in a row in xcats, where the action's own install of wrangler failed
first and the missing setup would have failed next. "Set it up" below is written to be handed to the
owner. It comes before the workflow file reaches `main`.

**What is proven and what is not.** Nobody has run either workflow of the reference app on GitHub,
and nobody has deployed it to Cloudflare. What was checked: the YAML parses, the scripts pass
`shellcheck`, the four multi-line scripts of `deploy.yml` run under bash against a scratch
repository with a bare remote (`scripts/release/__tests__/workflow.test.ts`), no `run:` line of
either file holds a `${{ }}` expression, the deploy command's flags exist in the installed
wrangler, and the built site was served by wrangler's local Pages emulator with the real
`_headers`. In xcats the deploy workflow had 60 successful runs and no failure once it was set
up. "The first real run" below lists what to watch.

Paths in this guide are under `reference/`, the model app. Take its files one pattern at a time,
the way the table under [Reference files](#reference-files) marks each. Never take its
`package.json` or lockfile: a copy carries old versions into your app (see `start-a-new-app.md`).

## The rules

1. **The setup outside the repository comes before the workflow is merged.** A workflow that
   cannot pass yet is not merged. The owner sees every red run, and a deploy that never worked is
   found hours later.
2. **The deploy workflow checks its own setup first, before it pushes anything.** A release that
   is made with nowhere to deploy it leaves `main` a version ahead of what users have.
3. **CI runs every check an agent runs, up to and including the build.** The deploy builds after
   its release is already on `main`. A build that fails must fail on the pull request.
4. **The browser checks are not in CI.** `check:updates` and `perf` need a real browser and, for
   `perf`, a quiet machine. Agents run them before they call work done. The owner asked for the
   performance check to stay out of GitHub.
5. **Deploy only when a release was made, when the workflow is run by hand, or on a rerun.** Every
   build differs from the last, so every deploy offers every user an update.
6. **`wrangler` is a dev dependency, and the action is given no `wranglerVersion`.** The action
   then uses the installed copy. Asked for a version, it installs one itself with pnpm, and pnpm
   refuses the install script of `workerd`. That was the 14 failed deploys.
7. **Every install script has a decision in `pnpm-workspace.yaml`.** pnpm 12 fails the install
   otherwise, also under `--frozen-lockfile` in CI. `pnpm approve-builds` writes it under
   `permissions`, as `build: true` or `build: false` ([stack.md](stack.md), rule 2).
8. **A step's script holds no `${{ }}`.** Values reach it through `env`. The script is then plain
   bash that a test can run, and a branch name can never become shell code in it. An action's
   `with:` input is not a script, and the rule does not reach it: the deploy step's `command`
   holds the project's name and the branch's name as expressions. That workflow runs on a push
   to `main` or by hand, so the name is `main` or a branch that somebody with write access
   chose. How the action runs that line was not looked at.
9. **The release commit and its tag are pushed together, or not at all.** `git push --atomic`, and
   the tag is never created locally first.
10. **Deploy `dist/client`, and fail if it holds a `404.html`.** Pages answers an unknown path with
    `index.html` only while the site has no top-level `404.html`. That default is the whole
    single-page fallback.
11. **`/sw.js` and `/releases.json` are served `no-cache`. `/assets/*` is cached for a year.** The
    first two must be fresh for updates to be found. The asset names hold a content hash, so a
    cached copy is never stale.
12. **No two header rules match the same path.** Pages joins the values of every rule that
    matches, and a file then gets two `Cache-Control` values.
13. **Node and pnpm are each named in one place.** Node in `.node-version`, pnpm in
    `packageManager` in `package.json`. The workflows read both. Your machine and CI then run the
    same versions.
14. **The checks list in `AGENTS.md` names every check that CI runs,** and the two browser checks
    after them. The owner's merge tooling reads the list to decide whether a pull request may
    land. `pnpm release:check` is on it: CI runs it on pull requests only, and it is the check an
    agent forgets.

## How it works

### Set it up

Six things, all of them before `deploy.yml` reaches `main`. The order among them is free: in a
new app the first tag is pushed early, when the release files land
([start-a-new-app.md](start-a-new-app.md) says when each is due). The last column says who can do
it. Where it says "owner", an agent cannot: the step needs the owner's Cloudflare login, a value
only they may see, or a repository setting. Never ask for a token in chat, and never read one
back.

| # | What | How | Who |
| --- | --- | --- | --- |
| 1 | A Cloudflare Pages project | `pnpm exec wrangler login`, then `pnpm exec wrangler pages project create <name> --production-branch main` | Owner. The login opens their browser. The workflow does not create the project |
| 2 | A Cloudflare API token | Dashboard, My Profile, API Tokens, Create Token, Create Custom Token. Permission: **Account, Cloudflare Pages, Edit**. Account resources: include their account. Cloudflare shows the token once | Owner |
| 3 | The token and the account id as repository secrets | `gh secret set CLOUDFLARE_API_TOKEN` and `gh secret set CLOUDFLARE_ACCOUNT_ID`. Each asks for the value at a prompt, so it stays out of the shell history. The account id is on the Workers & Pages overview page, or in `pnpm exec wrangler whoami` | Owner |
| 4 | The project's name as a repository variable | `gh variable set CLOUDFLARE_PROJECT_NAME --body '<name>'` | Agent, with the owner's go-ahead. It is not a secret |
| 5 | The first release tag | On the commit whose `package.json` has that version, which with pull requests is the merge commit on `main` of the one that brought the release files: `git tag v0.1.0`, then `git push origin v0.1.0`. `public/releases.json` and `CHANGELOG.md` must already hold that version: see "The first release of a new app" in `releases-and-changelogs.md` | Agent, with the owner's go-ahead. It is a push |
| 6 | `main` accepts the workflow's push, and pull requests merge with a merge commit | Repository settings. If `main` is protected, GitHub Actions needs an exception: the release commit is pushed with the workflow's own token | Owner |

Then check what can be checked without seeing a secret:

```sh
gh secret list                          # the two names, no values
gh variable list                        # CLOUDFLARE_PROJECT_NAME
pnpm exec wrangler pages project list   # the project, if this machine is logged in
git ls-remote --tags origin 'v*'        # the first tag
```

Only then merge `deploy.yml`. `ci.yml` needs none of this and can go in first.

If the workflow is merged early anyway, its first step fails while a secret or the variable is
missing, names each one, and no release is made. That limits the damage; it is not a plan. Nothing
checks for the Pages project or the tag. Without the project, a release is pushed and the deploy
then fails, which is the state rule 2 is there to prevent. Without the tag, the Release step
fails.

What the project name does: the site is at `https://<name>.pages.dev`. `--production-branch main`
makes a deploy with `--branch=main` the production one. Any other branch name gives a preview.

### `ci.yml`, line by line

| Lines | What it does | Why |
| --- | --- | --- |
| `on: push: branches: [main]` and `pull_request` | Runs on every pull request and on `main` | A direct push to `main` is checked too |
| `concurrency: group: ci-${{ github.ref }}`, `cancel-in-progress: true` | A newer push to the same branch cancels the older run | The older run is pointless |
| `permissions: contents: read` | The job can read the repository and nothing more | CI changes nothing |
| `actions/checkout@v7` with `fetch-depth: 0` | The whole history and the tags | The notes check compares the branch with where it left its base. A shallow clone has no such commit |
| `pnpm/action-setup@v6` with `cache: true`, before `setup-node` | Installs the pnpm named in `packageManager` and caches the store | No version in the workflow to drift from `package.json` |
| `actions/setup-node@v7` with `node-version-file: .node-version` | Installs the Node the repository names | Rule 13 |
| `pnpm install --frozen-lockfile` | Installs exactly the lockfile | Fails when the lockfile is behind `package.json`, or an install script has no decision in `pnpm-workspace.yaml` |
| "User notes": `if: github.event_name == 'pull_request'`, `env: BASE: origin/${{ github.base_ref }}`, `pnpm release:check --base "$BASE"` | Fails a pull request that changes the app and adds no user notes | It is the first check. Only on pull requests: on `main` there is no base to compare with |
| "Lint", "Format", "Typecheck", "Languages", "Test" | `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm i18n:check`, `pnpm test` | One named step each, so the run shows which check failed. "Format" fails on formatting, also of Markdown and JSON, and on imports that are out of order: `pnpm format` fixes both ([code-style.md](code-style.md)) |
| "Build": `pnpm build` | The production build, with the service worker step | Rule 3. xcats' CI had no build |

Not there on purpose: `check:updates`, `perf`, any deploy, any preview. The owner chose no
previews for pull requests.

### `deploy.yml`, line by line

**The frame**

| Lines | What it does | Why |
| --- | --- | --- |
| `on: push: branches: [main]` | Every merge starts a run | The run itself decides whether there is anything to release |
| `workflow_dispatch` with the boolean input `major` | A run by hand, with a checkbox for the next major version | The only way to a major version, and the way to deploy when no release is due |
| `concurrency: group: deploy`, `cancel-in-progress: false` | One run at a time, and a running one is never canceled. A waiting one can be: see "The decision" | Each run may push to `main` |
| `jobs: deploy:` with `runs-on: ubuntu-latest` | One job on GitHub's Linux runner | The scripts are bash |
| `permissions: contents: write`, `deployments: write`, on the job | Push the release commit and tag; record a GitHub deployment | The second is for the `gitHubToken` input of the wrangler action |

**The steps**

| Step | What it does | Load-bearing detail |
| --- | --- | --- |
| "Check the setup" | Reads the two secrets and the variable from `env` and fails with `::error::Not set: …` for each one missing | It is the first step, before checkout: nothing has been pushed yet (rule 2) |
| `actions/checkout@v7` | `ref: ${{ github.ref }}`, `fetch-depth: 0` | The branch's tip, not the commit that started the run. A rerun then builds the release the first try already made. The release needs every commit and tag |
| pnpm, Node, install | As in CI | |
| "Release" (`id: release`) | Runs the release script, commits, tags, pushes, and writes `version=<version>` to `$GITHUB_OUTPUT` | See below |
| "Decide whether to deploy" (`id: deploy`) | Writes `due=true` or `due=false`, and a notice when it is false | See below |
| `pnpm install --frozen-lockfile` again | Only when due | The release step may have moved the checkout to a newer `main` with another lockfile |
| `pnpm build` | Only when due | Builds the release commit, so the app's version is the new one |
| "Prepare the site" | Only when due. Fails if `dist/client/404.html` exists; copies `infra/pages/_headers` to `dist/client/_headers` | Rule 10 |
| "Deploy to Cloudflare Pages" | Only when due. `cloudflare/wrangler-action@v4` with `apiToken`, `accountId`, `gitHubToken` and the command below | No `wranglerVersion` (rule 6) |

"Only when due" is `if: steps.deploy.outputs.due == 'true'`, written on each of the last four
steps. Leave it off "Prepare the site" and that step fails at `cp` on every run without a release,
since nothing was built.

```yaml
command: pages deploy dist/client --project-name=${{ vars.CLOUDFLARE_PROJECT_NAME }} --branch=${{ github.ref_name }}
```

`dist/client` is the whole site. `dist/server` is also built and is never deployed.

**The Release step**

```yaml
if: github.ref == 'refs/heads/main'
env:
  MAJOR: ${{ inputs.major && github.run_attempt == 1 }}
```

Its script sets the commit author to GitHub's Actions bot, puts `--major` into the array `flags`
when `MAJOR` is `true`, and then tries up to three times:

1. `git fetch --tags origin main` and `git reset --hard origin/main`. The release is worked out
   from `main` as it is now, never from the commit that started the run.
2. `version="$(node_modules/.bin/tsx scripts/release/release.ts "${flags[@]}")"`. Not through
   `pnpm`, which may print lines of its own into the version.
3. No version: `exit 0`. Nothing was due.
4. `git add --all changelog CHANGELOG.md package.json public/releases.json`, then
   `git commit --message "chore(release): v$version"`.
5. `git push --atomic origin HEAD:refs/heads/main "HEAD:refs/tags/v$version"`. On success it
   writes the output and stops. On failure `main` has moved, and the loop starts again.

Load-bearing:

- **`--atomic`, and no local tag.** The commit and its tag land together or neither does. A tag
  made locally before a push that then failed would be the last version the next try counts
  from.
- **`run_attempt == 1` in `MAJOR`.** A rerun must not make a second major version.
- **The `if`.** Run by hand on another branch, the workflow makes no release. It still deploys,
  with that branch's name, which Pages treats as a preview at `<branch>.<project>.pages.dev`.
- **A push made with the workflow's own token starts no workflow.** So the release commit does not
  start a second deploy. It also gets no CI run.
- **Three tries.** Two merges a few seconds apart both work. After three lost races the step
  fails with "could not push the release"; rerun it.

**The decision**

```yaml
env:
  DUE: ${{ steps.release.outputs.version != '' || github.event_name == 'workflow_dispatch' || github.run_attempt > 1 }}
```

A deploy is due when this run made a release, when it was started by hand, or when it is a rerun.
Otherwise the run ends green with the notice "No release, so no deploy. Run the workflow by hand to
deploy anyway."

The rerun case is the repair for a deploy that failed after its release was pushed. The release is
already on `main`. The rerun checks out the tip, the release step finds nothing new, and the
deploy goes ahead because `run_attempt` is above 1. Without a rerun, the next push deploys only if
it makes a release of its own.

One thing about `concurrency` that was seen in lembrar: when several runs queue up in one group,
GitHub keeps the running one and the newest waiting one, and drops waiting ones in between. A
dropped run shows as canceled in the list of runs. Here that loses no merge. The run that survives
works the release out from the last tag up to `main` as it is then, so it covers every merge, in
one release in place of two. What a dropped run can lose is what only a run by hand carries: the
`major` checkbox, or a deploy when no release is due. If a run you started by hand was canceled
while it waited, start it again.

### Testing a workflow before it is merged

A workflow cannot be run before it is on GitHub, so the reference tests what it can:

- **The four multi-line scripts of `deploy.yml` are read out of the YAML and run with bash** in a
  scratch repository with a bare remote (`scripts/release/__tests__/workflow.test.ts`; the YAML
  reader is `scripts/release/__tests__/util/workflow.ts` and the scratch repository is
  `scripts/release/__tests__/util/scratch.ts`). The one-line steps and `ci.yml` are not run. The
  cases: the release commit and tag are pushed
  and the version is passed on; a rerun makes no second release and the deploy is still due;
  nothing is pushed for a docs-only merge; the release is worked out again when `main` moved, and
  the lost try leaves no tag; a major release; a broken notes file fails and pushes nothing; and
  the three small steps ("Check the setup", "Decide whether to deploy", "Prepare the site").
- **One test fails if any `run:` line of either workflow holds `${{`** (rule 8). That is what
  makes the first point possible.
- **By hand:** parse the YAML, run `shellcheck` on the scripts, and read
  `pnpm exec wrangler pages deploy --help` for the flags the command uses.

What none of this can show: the triggers, the `${{ }}` expressions, the three setup actions, the
wrangler action, and whether GitHub accepts the push. Those wait for the first real run.

### The first real run

Nobody has seen these on GitHub for the reference app. Watch each one the first time, and write
down what happened.

On the first pull request:

- [ ] `pnpm/action-setup@v6` installs the pnpm version from `packageManager`, and `cache: true`
      saves a cache.
- [ ] `actions/setup-node@v7` reads `.node-version`.
- [ ] `pnpm install --frozen-lockfile` passes. If it stops with `ERR_PNPM_IGNORED_BUILDS`, a
      package has no decision in `pnpm-workspace.yaml`.
- [ ] "User notes" finds `origin/<base>` and passes or fails for the right reason.

On the first merge that changes the app:

- [ ] "Check the setup" passes.
- [ ] "Release" pushes `chore(release): v<version>` and the tag to `main`. If the push is refused,
      step 6 of the setup is not done.
- [ ] No second Deploy run starts from that push.
- [ ] The log of the Pages step does not say it is installing wrangler.
- [ ] The deploy succeeds and the site is at the project's URL.

Then, with `site` set to that URL:

```sh
asset="$(curl -s "$site/" | grep -o '/assets/[^"]*\.js' | head -1)"
curl -sI "$site$asset" | grep -i cache-control          # public, max-age=31536000, immutable
curl -sI "$site/sw.js" | grep -i cache-control          # no-cache
curl -sI "$site/releases.json" | grep -i cache-control  # no-cache
curl -s -o /dev/null -w '%{http_code}\n' "$site/items"  # 200: the fallback works
curl -sI "$site/assets/nope.js" | grep -i -E '^HTTP|content-type|cache-control'
```

The last line is the sharp edge described under "The headers". After that, do the checks on a
phone in `pwa.md` and `updates.md`.

### The headers

The rules of `infra/pages/_headers`, without its comments:

```
/assets/*
  Cache-Control: public, max-age=31536000, immutable

/sw.js
  Cache-Control: no-cache

/releases.json
  Cache-Control: no-cache
```

| Rule | What it is for | Without it |
| --- | --- | --- |
| `/assets/*` cached for a year, `immutable` | Vite's asset names hold a content hash. The browser never asks again for a file it has | The files fall under Pages' default and are checked again each time the browser fetches one. It still works |
| `/sw.js` `no-cache` | The browser checks the worker file on every look for an update | An update could be found late. Browsers skip the HTTP cache for this file by default; the header keeps that from depending on a default or on something in between |
| `/releases.json` `no-cache` | The update sheet reads the next version's notes from here | The sheet could show a new version with old notes or none |
| Everything else | Pages' own default: `public, max-age=0, must-revalidate`, with an ETag | |

Load-bearing:

- **The rules do not overlap** (rule 12). If you need a rule for `/*`, remove the inherited header
  in the more specific rule with `! Cache-Control`.
- **The file must be at the root of the deployed folder.** It lives in `infra/pages/` and the
  workflow copies it in. That location is a leftover from lembrar; the file would also work in
  `public/`, where Vite would copy it. Either way it is in `APP_PATHS`, so a change to it makes a
  release.
- **There is no `_redirects` file.** The fallback to `index.html` needs none, and a
  `/* /index.html 200` rule can trip Pages' redirect-loop warning.

There are no security headers. Neither app had any, and none were tried.

**A sharp edge: a missing asset gets the app's page, cached for a year.** In wrangler's local
Pages emulator, a request for a file under `/assets/` that does not exist is answered with
`index.html`, status 200, and `Cache-Control: public, max-age=31536000, immutable`. The fallback
gives the page, and the header rule matches by the path that was asked for.

- **What is known.** It happens in `wrangler pages dev`, with the reference's own build and
  headers. It was seen twice, the second time while this guide was written.
- **What is not known.** Whether production Pages does the same. The `curl` line above answers it
  on the first deploy.
- **Why it would matter.** After a deploy, a page of the old build may ask for a chunk that is
  gone. It would get HTML where it expects a script, and the browser could keep that answer for
  the URL for a year. Users of the installed app are mostly shielded, because every chunk the
  running version needs is in its precache. The chunks left out of the precache are not: the
  first-visit page handles a failed load by starting the app (see `pwa.md`).
- **What was not tried.** A `404.html` inside `assets/` only, so that a missing asset gets a real
  404 while the top level keeps the fallback. Whether Pages treats a nested `404.html` that way
  was not checked. Do not add one without testing it on a preview deploy.

Any lazy chunk you leave out of the precache needs the same care as the first-visit page: a
failed `import()` must lead somewhere.

### Wrangler in the repository

`wrangler` is in `devDependencies`, and `pnpm-workspace.yaml` decides `workerd`'s install script:

```yaml
permissions:
  workerd:
    build: true
```

The wrangler action looks for a wrangler in the checkout. With none, or when `wranglerVersion` asks
for a version, it runs the package manager to add one. With pnpm that fails twice over: it changes
`package.json` in CI, and pnpm stops at `workerd`'s undecided install script with
`ERR_PNPM_IGNORED_BUILDS`. With the dev dependency the action installs nothing, and you also get
the local emulator.

Wrangler prints a banner that recommends another tool, `cf`. Do not adopt it on your own: the
banner itself says it needs the user's approval, and it was not tried. `WRANGLER_HIDE_BANNER=true`
hides the banner.

### See it locally the way Pages serves it

No Cloudflare login is needed:

```sh
pnpm build
pnpm preview        # port 4273
curl -sI http://localhost:4273/sw.js | grep -i cache-control
```

`preview` in the reference's `package.json` is these two commands:

```sh
cp infra/pages/_headers dist/client/_headers
WRANGLER_HIDE_BANNER=true wrangler pages dev dist/client --port 4273 --compatibility-date=2026-12-17
```

The emulator applies `_headers`, falls back to `index.html` for unknown paths, and redirects
`/index.html` to `/`, as Pages does. What it answered for the reference's build, on 30 December
2026:

| Path | Status | `Cache-Control` |
| --- | --- | --- |
| `/`, `/menu/info`, a path the app does not know | 200, the shell | `public, max-age=0, must-revalidate` |
| `/sw.js`, `/releases.json` | 200 | `no-cache` |
| `/assets/<a file that exists>` | 200 | `public, max-age=31536000, immutable` |
| `/assets/<a file that does not exist>` | 200, the shell | `public, max-age=31536000, immutable` (the sharp edge under "The headers") |
| `/index.html` | 308 to `/` | |

Load-bearing in the script:

- **The copy of `_headers`.** The emulator reads the file from the folder it serves, as the deploy
  does. Without the copy every file gets the default header and you are not looking at what the
  host will send. The next `pnpm build` empties `dist/client`, so the copy never lingers.
- **Not `vite preview`.** In a TanStack Start project that command starts Start's own server,
  which renders each path in Node and answers an unknown one with 404 (see `app-shell.md`). The
  scaffold's `preview` script is that command: replace it.

Free to change: the port; and the two things that only keep the output quiet.
`WRANGLER_HIDE_BANNER` hides Wrangler's banner. `--compatibility-date` stops the warning that no
date is set, and any past date does: a site without Functions runs no Worker code. The command
keeps running until you stop it, and it writes its state to `.wrangler/`, which `.gitignore`
lists.

Started in the background, it is a chain: pnpm, the script's shell, Wrangler, and `workerd`,
which holds the port. Stop it by the port, not by a command's text: find what listens there and
end its parent, which is Wrangler:

```sh
listener=$(ss -ltnpH 'sport = :4273' | grep -o 'pid=[0-9]*' | cut -d= -f2)
kill $(ps -o ppid= -p "$listener")   # Wrangler; the shell, pnpm and workerd go with it
ss -ltnH 'sport = :4273'             # prints nothing when it is gone
```

Run on 30 December 2026 on Linux with Wrangler 4.177.0: the port was free and no process of the
chain was left. Two ways that do not work, both seen that day:

- **Ending the listener itself,** which is also what `fuser -k 4273/tcp` does: Wrangler starts
  another `workerd` on the same port.
- **A match on a command's text.** A trial port matched the text it had typed to start the
  server; that ended the script's shell and left Wrangler and `workerd` running. A looser text
  can also end another project's server: the port is the one thing that is yours.

### Limits to know

Cloudflare Pages, Free plan, as its limits page read on 30 December 2026: 20,000 files in a site,
25 MiB a file, 500 builds a month, and a deployment kept for 30 days or while it is among the 100
most recent. The page speaks of the builds Pages runs itself on a push to a connected repository.
It does not say whether an upload by wrangler, which is what this workflow does, counts as one.
Plan as if it does: the release design makes one deploy for each merge that changes the app, and
xcats made twelve in one day.

### What was set aside

| Alternative | Why not |
| --- | --- |
| A preview deploy for each pull request | The owner said no. lembrar had it: the workflow also ran on `pull_request`, deployed with the head branch's name, skipped forks (they have no secrets) and wrote the URLs to the job summary. That is the model if the answer changes |
| Deploying every push to `main` | Rule 5. Every user would be offered an update after a docs change |
| Workers static assets in place of Pages | Cloudflare's docs now point new projects to Workers. The owner asked for Pages, and Pages has no end date. The move was not tried. It would mean: a `wrangler.jsonc` with `assets.directory` and `not_found_handling: "single-page-application"`, `wrangler deploy` in place of `pages deploy`, another token permission, another domain, and a re-test of the `/index.html` redirect, the headers and the offline fallback |
| The `cf` CLI | Not adopted; see above |
| Installing wrangler globally in CI and passing `wranglerVersion` | lembrar's way. It works. The dev dependency is one step fewer and gives the local emulator |
| `check:updates` and `perf` in CI | Rule 4 |
| An AI step in CI | See `releases-and-changelogs.md` |
| Squash merges | See `releases-and-changelogs.md` |

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.
The two workflows are marked from the files alone: no port has taken them, and they have never
run on GitHub.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `.github/workflows/ci.yml` | As it is | The checks |
| `.github/workflows/deploy.yml` | As it is | Setup check, release, the decision, build, deploy |
| `infra/pages/_headers` | As it is | The cache rules |
| `pnpm-workspace.yaml` | Not taken: the scaffold and pnpm write yours | The install script decisions, with the reason for `workerd` |
| `package.json`, `pnpm-lock.yaml` | Not taken: pnpm writes yours | `packageManager`, the scripts CI calls, `wrangler` in `devDependencies` |
| `.node-version` | Not taken: a command of step 1 writes it | The Node version for CI and for your machine |
| `scripts/release/__tests__/workflow.test.ts`, `scripts/release/__tests__/util/workflow.ts` | As it is | Running the deploy workflow's scripts in a test: the cases, the YAML reader |
| `scripts/release/__tests__/util/scratch.ts` | Changed: the temp folder's name | The scratch repository |
| `scripts/release/release.ts` | As it is | What the Release step runs |
| `AGENTS.md` | As a model | "Releases and deploys" and "Checks": the setup steps and the checks list an app gives its agents |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| Every deploy run failed, 14 in a row, from the merge that added the workflow. The owner noticed hours later (xcats) | The wrangler action was given `wranglerVersion: "4"`, ran `pnpm add wrangler@4`, and pnpm refused `workerd`'s install script. The workflow had been merged untested | Rules 6 and 7; rule 1 |
| The next run would have failed at login anyway (xcats) | No secrets, no variable, no Pages project | Rule 1, and "Check the setup" (rule 2) |
| 18 failed runs, and the owner asked twice why builds were failing (lembrar) | The workflow ran on every push and pull request before its inputs existed | Rule 1 |
| The first production deploy would have failed late (lembrar) | There was no Pages project: the workflow does not create it | Step 1 of the setup |
| The owner could not create the API token without help | The dashboard offers many permissions | Step 2 names the one: Account, Cloudflare Pages, Edit |
| Production deploys stopped, and had not started again when this was written (lembrar) | A check of data outside the repository ran inside the deploy job and failed | Keep the deploy job to what the repository holds. A check of outside data blocks every fix behind it |
| A waiting production run was canceled (lembrar) | Three pushes within minutes: GitHub drops a waiting run when a newer one queues in the same group | The release is worked out from `main` as it is, so a dropped run loses no merge. A run by hand that was dropped is started again |
| Eleven CI runs failed, all at the format check (xcats) | Biome also formats Markdown; docs were committed unformatted | Run `pnpm format` before you commit. The release script formats what it writes |
| The site would have been deployed from the wrong folder after the move to TanStack Start | The build writes `dist/client` and `dist/server` | Rule 10: `dist/client`, and the `404.html` guard |
| A file was served with two `Cache-Control` values (lembrar) | Pages joins the values of every header rule that matches | Rule 12 |
| Every user was offered an update after a docs-only push | Every build differs, and every merge was deployed | Rule 5 |
| A deploy failed after its release was pushed, and later pushes deployed nothing | Only a run that makes a release deploys | Rerun the failed run |
| The workflow could take other text for the version | `pnpm --silent` can still print | The script is run with `node_modules/.bin/tsx` |
| Two branches that each added a dependency conflicted in the lockfile (lembrar) | Parallel branches | Take `main`'s `pnpm-lock.yaml`, then run `pnpm install` |

## What to re-check because tools change

Last verified here: `actions/checkout` v7, `actions/setup-node` v7, `pnpm/action-setup` v6,
`cloudflare/wrangler-action` v4, `wrangler` 4.177.0, pnpm 12.15.0, Node 24, December 2026.

- **The action majors.** A new major can change an input:

  ```sh
  gh release list --repo actions/checkout --limit 2
  gh release list --repo actions/setup-node --limit 2
  gh release list --repo pnpm/action-setup --limit 2
  gh release list --repo cloudflare/wrangler-action --limit 2
  ```

  Then read the README of any that moved, for `cache`, `node-version-file`, `wranglerVersion` and
  `gitHubToken`.
- **The deploy command's flags:**

  ```sh
  pnpm exec wrangler pages deploy --help
  ```

- **Whether Pages is still the place for a new project.** Read the first lines of the Pages docs:

  ```sh
  gh api repos/cloudflare/cloudflare-docs/contents/src/content/docs/pages/index.mdx \
    -H "Accept: application/vnd.github.raw" | head -20
  ```

  If Pages gets an end date, read Cloudflare's guide for moving from Pages to Workers and plan the
  re-tests named under "What was set aside".
- **The fallback rule.** Cloudflare's "Serving Pages" page says when `index.html` is served for an
  unknown path. Read it if a deep link ever returns 404.
- **The token permission.** If the dashboard renames it, a deploy fails with an authentication
  error. The name in step 2 is what it was called in December 2026.
- **Node.** Node 26 has been the Active LTS since October 2026 and was not tried here. Before you
  change `.node-version`:

  ```sh
  gh api repos/nodejs/Release/contents/schedule.json -H "Accept: application/vnd.github.raw"
  ```

- **pnpm's rules for install scripts and new versions:**

  ```sh
  npm view pnpm version dist-tags
  gh api repos/pnpm/pnpm.io/contents/docs/settings/build.md -H "Accept: application/vnd.github.raw"
  ```

  pnpm also refuses a version published less than a day ago. Take the newest version it allows;
  do not turn the rule off.
- **`pnpm/setup`,** a newer action that could replace both setup steps. It was not tried.
- **After changing a step's script,** run `pnpm test scripts/release`, and keep the script free of
  `${{ }}`.

## Where it came from

- The first workflow, `_headers`, the `404.html` guard, the local Pages emulator, the setup steps
  and the token permission: lembrar PR #25 and the two sessions where its owner asked why builds
  were failing.
- CI and the deploy workflow in xcats: PR #5, and the fix for the failed deploys the same night.
- Release, then deploy only when a release was made, the retry loop, the atomic push, the major
  checkbox: xcats PRs #79 and #81.
- New in the reference app: the "Check the setup" step before anything is pushed, no default
  project name, the build in CI, `node-version-file`, and the tests that run the workflow's shell
  steps.

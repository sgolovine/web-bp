# Maintaining web-bp

## What it is and when you need it

web-bp is only worth reading while it is true. This guide says how to keep it so: when to check
it against today's tools, how to do that, how to change the reference app without breaking it,
where a new correction from the owner goes, and what in the repository nobody has verified yet.

Read it when you are asked to update web-bp, when an agent reports that a guide did not match a
tool, when the owner corrects something that the next app should get right the first time, and
before you start a new app if the dates in [stack.md](stack.md) are more than a month or two old.

## The rules

1. **A guide and its reference code change together,** in one commit or one pull request. A guide
   that describes code the reference no longer has sends an agent looking for it. Reference code
   with no guide gets copied without its reasons.
2. **`reference/` always passes its checks.** Every guide points into it, and an agent trusts
   what it reads there. Run every check in `reference/AGENTS.md` before you commit a change to it.
3. **Write down only what you ran.** A version in [stack.md](stack.md) means "this was installed
   and the checks passed on that date". If you did not run it, do not change the number. If you
   could not verify a claim, say so in the text and add it to the list at the end of this guide.
4. **Versions are a record, not a target.** Upgrading the reference app is how the record is
   renewed. It never becomes a reason to copy `reference/package.json` into an app.
5. **A correction from the owner is recorded where the next agent will find it,** the same day:
   the guide, the reference code, [pitfalls.md](pitfalls.md), and
   [working-with-the-owner.md](working-with-the-owner.md) when it is about how they work. They
   should never have to say a thing twice.
6. **No personal details.** No email address, account id or home-directory user name, anywhere.
   Write "the owner". Repository names are fine. Do not quote the owner's chat messages: state
   the rule and its reason.
7. **Write for an agent that has never seen the repository.** Plain words, short sentences,
   American English. A rule is an instruction with its reason in the same breath, and it names the
   exact tag, option or path. Say which details are load-bearing.

## When to re-verify

| When | What |
| --- | --- |
| Before a new app is started, if the last check is more than a month or two old | The quick check below. The UI SDK alone will have had several releases |
| A tool in the stack has a new major version, or the scaffold command changed | The full check below |
| An agent's report says a guide differed from what a tool did | That guide, its reference files, and the tool's row in [stack.md](stack.md) |
| The owner corrects something in an app | [Recording a correction](#recording-a-correction-from-the-owner) |
| A new major version of iOS | Only the owner can: the device checklist in [mobile-and-ios.md](mobile-and-ios.md) and the update watch list in [updates.md](updates.md) |
| Something on the unverified list gets verified | Write what happened into the guide, and take the item off the list here and in the root `README.md` |

## How to re-verify

### The quick check

About ten minutes. It tells you whether a full check is due.

1. Run the commands under "Check this next time" in [stack.md](stack.md), and compare with its
   table of versions and its "What is moving" table.
2. Scaffold into an empty folder of your own under `/tmp`, never inside this repository, with the
   command in [start-a-new-app.md](start-a-new-app.md).
3. Compare the result with "What the scaffold gave" in [stack.md](stack.md): `package.json`, the
   list of files, `pnpm-workspace.yaml`, `components.json`, `vite.config.ts`.

If the scaffold is the same and no tool moved a major version, write the new date and stop. If
something differs, do the full check.

### The full check

1. **Run the tidy-up** from [start-a-new-app.md](start-a-new-app.md), step 1 and step 2, in that
   scratch folder, each command as written. Every command must pass and the build must be green
   at the end. A command that fails, or does something else than the guide says, is a guide to
   fix.
2. **Upgrade the reference app** (next section) and run its checks.
3. **Go through "What to re-check because tools change"** in each guide whose tool moved. Each
   entry gives a command or a file.
4. **Update the record:** the versions and dates in [stack.md](stack.md), its "What the scaffold
   gave", its "What was run", and the tidy-up in [start-a-new-app.md](start-a-new-app.md) if a
   command changed. Change the date in a guide only for what you ran.
5. **Delete the scratch folder.**

## Updating the reference app

The reference app is in `reference/`, with its own `AGENTS.md`. Read that first: it is the app's
rules, and they apply to you.

- **One tool at a time.** Upgrade, run the checks, commit, then the next. When five packages move
  at once and a check fails, nothing tells you which one did it.
- **See what is behind:** `pnpm outdated`. It exits 1 when it lists something; that is not an
  error. `@types/node` will show a newer major on purpose: it follows the Node in `.node-version`.
- **Upgrade with a version that pnpm allows:** `pnpm add <package>@latest`, with `-D` for a dev
  dependency. For the exact pins add `-E`: `pnpm add -E @ui-sdk/react@latest @ui-sdk/core@latest`,
  `pnpm add -D -E @biomejs/biome@latest`, `pnpm add -D -E playwright@latest`. pnpm will not take a version published less than a day
  ago; take what it gives.
- **After a Biome upgrade** run `pnpm exec biome migrate --write`, so that `$schema` in
  `biome.json` names the new version.
- **After a Playwright upgrade** run `pnpm exec playwright install chromium`.
- **After a UI SDK or vaul change** open every sheet, dialog and confirmation, and both orders of
  the Layers bench on the dev tools page (`reference/src/ui/dev-layers.tsx`). The stacking of
  drawers and dialogs is what a UI SDK release breaks first, and no automatic check covers it.
- **If an install stops with `ERR_PNPM_IGNORED_BUILDS`,** a new dependency wants to run an install
  script. Decide that one package and write why beside the decision ([stack.md](stack.md)).

Then every check, from `reference/`, in this order (the list in `reference/AGENTS.md` is the one
to follow if it has changed):

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm format:check
pnpm typecheck
pnpm i18n:check
pnpm test
pnpm build
pnpm check:updates
pnpm perf
```

The last two drive Chromium. `pnpm perf` needs a quiet machine and takes a lock for the whole
machine, so do not run builds or tests beside it.

`pnpm release:check` is in the reference's own list and not in this one. Inside web-bp the
reference app is a folder of a larger repository, so the check has no release history to compare
with. It runs in the rehearsal: copy the committed `reference/` into a scratch folder under
`/tmp`, make it a git repository of its own with a bare `origin` and the tag `v0.1.0`, and run
the whole list there, with a branch that changes the app. `pnpm perf` needs the same: a
repository whose base holds the app at its root.

Then look at it: serve the build as [pwa.md](pwa.md) says under "Check it offline", and open it
at 375px and 1280px, in light and in dark. The dev server uses port 5273. Check which ports are
free before you start a server, and stop only what you started.

**When you change a pattern, not only a version:** change the guide in the same commit. Say what
changed and why in the guide's own words, add a row under its "What broke before" if something
broke, and add the same row to [pitfalls.md](pitfalls.md). If the rule is one an app's agents
must follow, it also goes into `reference/AGENTS.md`, which is the model for every app's own
file.

**The lockfile in `reference/` is committed on purpose.** It is the record of what was verified.
It is never copied into an app.

## Recording a correction from the owner

A correction is anything the owner had to say because an agent got it wrong: a bug on their
phone, a screen they sent back, a rule they stated, a thing they asked to have removed.

First fix it in the app where it happened, and in that app's own `AGENTS.md`. Then bring it here,
so that the next app starts with it:

| Where | What to write | Always? |
| --- | --- | --- |
| The guide for the topic | The rule, with its reason, in "The rules". A row in "What broke before": the symptom, the cause, the rule. A line in "Where it came from": the app and the pull request | Yes |
| `reference/` | The code that shows the rule followed, with a comment that says why wherever the reason is not plain. If a linter can check it, the lint rule. If agents must follow it by reading, a line in `reference/AGENTS.md` | When code or a rule can show it |
| [pitfalls.md](pitfalls.md) | One row in the right area, with words in the symptom that someone would search for | Yes |
| [working-with-the-owner.md](working-with-the-owner.md) | The rule, marked firm, with how often it came up | Only when it is about how they work or what they like, not about how the app is built |
| [README.md](README.md) of this folder, and the root `AGENTS.md` | A line in the index | Only when a new task or a new guide appears |

How to write it:

- **State the rule and the reason. Do not quote the owner.** "Dev tools are in every build and on
  in none, so that they work in the installed app on a phone", not what was said in the chat.
- **Keep what the owner decided apart from what you inferred.**
  [working-with-the-owner.md](working-with-the-owner.md) marks each rule firm or inference; keep
  doing that.
- **Say how sure it is.** "Fixed, and the gap was not reported again" is different from "measured
  on the phone". If nobody saw it on a device, say so.
- **Give the provenance in a few words:** the app and the pull request ("xcats PR #81").
- **If the correction overturns a rule, remove the old rule everywhere:** the guide, the
  reference code, `reference/AGENTS.md`, the pitfalls row. Two rules that disagree are worse than
  none.

## Adding or changing a guide

- Every guide about a part of the app has the same sections, in this order: what it is and when
  you need it; the rules, each with its reason; how it works, with the load-bearing details
  called out; the reference files; what broke before; what to re-check because tools change;
  where it came from.
- The file names are fixed, because guides, the index and the skill link to them. Do not rename
  one. A new guide gets a line in this folder's [README.md](README.md) and in the root
  `AGENTS.md`.
- `docs/` has no formatter. Wrap prose at 100 columns and keep tables simple. Inside
  `reference/`, Biome formats Markdown too: run `pnpm format` there before you commit.
- Check every path you cite: it exists under `reference/`, or it is a file the reader will
  create. Check every command: you ran it, and you say where.

## Known to be unverified

As of 30 December 2026. Each item is something a guide describes and nobody has seen work. When
you verify one, write what happened into its guide and remove it here and from the root
`README.md`.

| What | What is unproven | Who can verify it |
| --- | --- | --- |
| The two GitHub workflows | Neither has run on GitHub. The four multi-line shell steps of the deploy workflow ran locally in scratch repositories. Unproven: the triggers and `${{ }}` expressions, `pnpm/action-setup@v6` with `cache: true`, `actions/setup-node@v7` reading `.node-version`, `cloudflare/wrangler-action@v4` using the repository's own Wrangler, and the workflow's token pushing the release commit to a protected `main` | The first agent to add them to a real app, by watching the first runs |
| A deploy to Cloudflare Pages | No project was created and nothing was uploaded. Unproven: `wrangler pages project create`, the token permission, the `_headers` file in production, and the fallback to `index.html` in production. The build was served only with `wrangler pages dev` | The owner, with the first app |
| A missing asset on the host | Under `wrangler pages dev` a request for an asset that does not exist gets the shell, with the one-year cache header of `/assets/*`. Whether production does the same is not known, and what to do about it is not decided | The owner decides; then an agent |
| Anything on a real iPhone or Android phone | The reference app was never installed on a device. Unproven there: the status bar and safe areas, the Home Screen icon and splash, the install steps on screen, an update arriving on resume, how a vaul sheet feels, Reduce Motion | The owner |
| Safari and WebKit | `pnpm check:updates` and `pnpm perf` drive Chromium only, because Playwright runs service workers only there. Nothing was run in WebKit | The owner on a device |
| The Portuguese texts | Written by an agent, not read by a fluent reader. The language is marked `draft`, so it is not offered to users | The owner |
| Node 26 | It is the Active LTS. Everything here ran on Node 24 | An agent, when the owner moves |
| pnpm newer than 12.15.0 | Not tried. 12.15.0 already writes build decisions in two forms (`allowBuilds` and `permissions`); which one a newer pnpm prefers is not known | An agent, at the next full check |
| The order of work as a port | Steps 1 and 2 of [start-a-new-app.md](start-a-new-app.md) were run in an empty folder. Steps 3 to 16 describe the reference app and were never carried out as a port into a fresh scaffold | The first agent to start a real app |
| The skill's GitHub fallback | On 30 December 2026 the owner's `web-bp` repository on GitHub existed and was empty: nothing had been pushed. `gh repo clone web-bp <folder>` found it and cloned an empty repository. Until `main` is pushed, the skill works only with the local checkout | The owner, by pushing |
| The UI SDK drawer against vaul | The owner chose vaul when the UI SDK was at beta.24. Nobody compared today's UI SDK drawer with vaul on an iPhone | The owner, with both built on the dev tools page |
| Workers static assets | Cloudflare recommends them over Pages for new projects. Not tried | The owner decides; then an agent |
| A long list | Saving into a list of 500 items takes about half a second in the reference app. The list is not virtualized, and whether it should be is not decided | The owner decides |

## Where it came from

- The rule that a guide and its code change together, and the fixed sections of a guide: the
  brief web-bp was built from.
- The unverified list: the reports of the agents that built the reference app and wrote the
  guides, 29 and 30 December 2026.
- `pnpm outdated`, the `-E` upgrades and `biome migrate` were run in a fresh scaffold on 30
  December 2026. The reference app's checks were run by the agents that built it; this guide's
  author did not run them again.

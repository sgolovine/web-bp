# Releases and changelogs

## What it is and when you need it

Every merge to `main` that changes the app becomes a numbered release, and a merge that makes no
release is not deployed. Nobody sets a version by hand. There are two changelogs: one for users,
shown in the app when it updates, and a technical one made from the commit messages.

Four pieces do it:

- **User notes:** a small file each pull request adds, saying what changed for the user.
- **A check** that fails a pull request which changes the app and has no such file.
- **A script** on `main` that picks the next version and writes both changelogs. It has no
  judgment in it: the same input gives the same output.
- **The deploy workflow,** which runs the script, commits, tags, pushes and deploys. That part is
  in `ci-and-deploy.md`.

Read this when you set up releases for a new app, when you open a pull request (you owe a user
note), when `pnpm release:check` fails, when a release did not happen or happened and should not
have, and when the build starts to read a path it did not read before.

How the app shows a version and its notes is in `updates.md`.

**What is proven and what is not.** The scripts and the four multi-line shell steps of the deploy
workflow run in tests, in scratch git repositories with a bare remote. Nobody has run the workflow
on GitHub for the reference app. The same design ran in xcats, which went from 0.1.0 to 0.11.0 in
three days.

Paths in this guide are under `reference/`, the model app. Take its files one pattern at a time,
the way the table under [Reference files](#reference-files) marks each. Never take its
`package.json` or lockfile: a copy carries old versions into your app (see `start-a-new-app.md`).

## The rules

1. **Every merge to `main` that changes the app is a release, and a merge that makes no release is
   not deployed.** Every build differs from the last, so every deploy offers every user an update.
   A deploy with nothing in it for the app must not happen by itself. A run by hand and a rerun
   deploy anyway (see `ci-and-deploy.md`).
2. **The version is picked on `main`, at merge, by a script.** Never in the pull request, never by
   hand. The owner merges several pull requests a day. If each set a version, they would all claim
   the same number and conflict.
3. **A pull request that changes the app adds one file of user notes,
   `changelog/pending/<branch>.md`.** One file for each branch, so parallel branches never touch
   the same file. The agent that did the work writes it, and the owner reads it in the diff
   before merging.
4. **"Nothing to announce" is said on purpose, with the one line `Internal`.** Because a file is
   always required, the check can fail an app change that has none.
5. **User notes are written for someone who uses the app and has never seen the code.** What they
   can now do, or what no longer goes wrong, in the names on the screen. No refactors, tests,
   tooling or docs.
6. **No AI runs in CI.** The owner asked for exactly this split: the notes are written with an
   agent's help, the version comes from a deterministic script. The agent writes the notes in the
   pull request, where they are reviewed. CI then needs no API key, and nothing unreviewed ships.
7. **A "New" note makes a minor version. Any other change to the app makes a patch. A change
   outside the app makes no release.** A major version comes only from a manual run of the
   workflow.
8. **`APP_PATHS` says what the app is, and you keep it true.** When the build starts to read a new
   path, add it. A change under a path that is not listed makes no release, so it is never
   deployed.
9. **The technical changelog is made from commit subjects.** Write Conventional Commits, each with
   a subject that makes sense on its own.
10. **Merge with a merge commit, never a squash.** A squash leaves the technical changelog one
    line for a whole pull request, and can bring back the notes of a stacked pull request that
    were already released.
11. **The script writes files and prints the version. The workflow commits, tags and pushes.**
    Only the version goes to stdout, so the workflow can read it. Everything else goes to stderr.
12. **The script formats what it writes.** CI checks the format of every committed file, and that
    includes the two changelogs.
13. **The version in `package.json` and the last release tag must agree, and the script refuses to
    run when they do not.** Running on would count the same changes twice.
14. **A new repository needs one release tag before the first release.** The script counts from
    the last tag.
15. **The scripts are tested by running them,** in scratch repositories, as part of `pnpm test`.
    They use git, and git behavior is what breaks.

## How it works

### The path of a change

| Step | Who | When |
| --- | --- | --- |
| Write `changelog/pending/<branch>.md` | The agent working on the branch | With the work, committed with it |
| Write commit subjects that read well in a changelog | The agent | Each commit |
| Read the notes | The owner | In the pull request, before merge |
| Check that the file exists and follows the format: `pnpm release:check` | CI | On every push to a pull request |
| Merge with a merge commit | The owner | |
| Pick the version, write `public/releases.json` and `CHANGELOG.md`, set `package.json`, delete the pending notes: `scripts/release/release.ts` | The deploy workflow | On the push to `main` |
| Commit `chore(release): v<version>`, tag `v<version>`, push both, build, deploy | The deploy workflow | Same run |

### Write the user notes

The file is `changelog/pending/<branch>.md`, named after the branch without a prefix such as
`feat/`. The full guide for a branch author is `changelog/README.md`; put a file like it in every
app and point `AGENTS.md` at it.

```md
## New

- Sort your items by name or by date.

## Improved

- A new item has a screen of its own.

## Fixed

- The list now fills the screen on desktop.
```

Or, when users will not notice the change, the whole file is one line. A reason after a colon is
optional:

```md
Internal: refactor of the item list.
```

The format is strict, and `parseNotes` in `scripts/release/util.ts` throws on anything else,
naming the file:

- only the headings `## New`, `## Improved`, `## Fixed`, and only those you need;
- each note one line that starts with `- `, at most 100 characters: a note is one line of the
  update sheet on a phone;
- at most 5 notes in a file: more and nobody reads them;
- a file with headings and no notes is an error. Say `Internal`.

The three headings are not written twice. `NOTE_KINDS` in `src/update/const.ts` is the list the
sheet draws, and the release script imports it.

How to write a note:

- Say what the user can now do, or what no longer goes wrong. "Sort your items by name", not "Add
  a sort param to the Items route".
- Use the names on the screen: Home, Items, Menu, Appearance.
- Compare with `main`, not with your last commit. A bug you made and fixed in the same pull
  request is not a note.
- **New** is something they could not do before. **Improved** is something they could, now
  better. **Fixed** was broken. The choice matters: "New" is what makes a minor version.
- Put the most important note first. If later work on the branch changes what users get, update
  the file.
- Mention speed only if a user would feel it.

The notes are in English only, in every language of the app. The sheet marks them `lang="en"`.
Whether they should be translated was never decided.

### The check: `pnpm release:check`

`scripts/release/check.ts` runs in CI on pull requests, with the pull request's base branch as
`--base`. It:

1. reads every file in `changelog/pending/`, so a file that breaks the format fails the check,
   whichever branch added it;
2. finds where the branch left its base (`git merge-base`), so what the base gained since does not
   count;
3. fails when the app changed since then and the branch neither added nor edited a `.md` file
   under `changelog/pending/`. A note the branch only deleted does not count.

A branch that leaves the app alone needs no file. For a stacked branch pass its parent:
`pnpm release:check --base <parent>`.

What it does not check: that the file is named after the branch, and whether the notes are any
good. The second is the owner's review.

### How the version is picked

`bumpFor` in `scripts/release/util.ts`, in this order:

| Merged since the last release | Version |
| --- | --- |
| The workflow was run by hand with "major" checked | Major: 0.4.2 to 1.0.0 |
| Any "New" note | Minor: 0.4.2 to 0.5.0 |
| Any other change to the app, direct pushes included, or any "Improved" or "Fixed" note | Patch: 0.4.2 to 0.4.3 |
| Only docs, CI, tests or tooling | No release and no deploy. The commits go into the next release's changelog |

"The app changed" is decided by `changesApp` and `isAppFile` in the same file. It is true when,
between the last release tag and `HEAD`:

- a changed file is under one of `APP_PATHS`, and is not `public/releases.json`, not under a
  `__tests__/` folder, and not a `.md` file; or
- `dependencies`, `devDependencies` or the `build` script in `package.json` differ. Another
  script, or the version itself, does not count; or
- `pnpm-lock.yaml` changed. It decides what is installed, so it always counts.

```ts
export const APP_PATHS: readonly string[] = [
  'src/',
  'public/',
  'infra/pages/',
  'scripts/build-sw/',
  'vite.config.ts',
  'tsconfig.json',
];
```

**This list is the thing a new app must get right.** It must hold everything that can change the
deployed site. A folder of content the build reads, a config folder, a second build script: each
goes here on the day the build starts to read it. If one is missing, a change to it merges, makes
no release, and never reaches users, with nothing red anywhere.

`tsconfig.json` is the entry that is easy to miss, because it looks like tooling. Vite reads it
for the `@/` alias (`resolve.tsconfigPaths` in `vite.config.ts`) and for the compiler options that
shape the output. The reference's list lacked it until a review asked what the build reads.

A release can have no notes at all: every file said `Internal`, or someone pushed to `main`
directly. It still updates every user, and the sheet then says "Small fixes and improvements."

The last version is the newest tag matching `v[0-9]*` that `HEAD` descends from
(`git describe --tags --abbrev=0`). So every clone that runs the script needs the full history and
the tags: `fetch-depth: 0` in the workflows, and `git fetch --tags` before you run it yourself.

### What the script writes

`pnpm release` runs `scripts/release/release.ts`. When a release is due it:

1. prepends an entry to `public/releases.json`:

   ```json
   {
     "version": "0.2.0",
     "date": "2026-12-30",
     "notes": {
       "new": ["Sort your items by name or by date."],
       "improved": [],
       "fixed": []
     }
   }
   ```

   The notes of every pending file are merged, files in name order. The file is an array, newest
   first, and the app reads it as it is (see `updates.md`).
2. adds a section to `CHANGELOG.md`, above the earlier ones: `## 0.2.0 (2026-12-30)`, then the
   commit subjects since the last tag, each with its short hash, grouped by Conventional Commit
   type (`COMMIT_SECTIONS` in `scripts/release/const.ts`): Features, Fixes, Performance,
   Refactoring, Documentation, Tests, Build and CI, Chores, and Other for a subject without a
   known type. Merge commits and earlier release commits are left out.
3. formats both files with Biome;
4. sets `version` in `package.json`, as text, leaving the rest of the file as it was. It looks
   for the line as Biome formats it (two spaces, `"version": "…"`) and throws when there is
   none, so a release never goes out with the old version in the file;
5. deletes the pending notes, and leaves `changelog/pending/.gitkeep`, so the folder is there for
   the next branch;
6. prints the version, alone, to stdout.

When nothing is due it prints nothing to stdout and says "nothing to release" on stderr. That
empty output is how the workflow knows there is nothing to deploy.

Load-bearing:

- **stdout is the version and nothing else.** The workflow captures it with `$(…)`. That is why
  the script runs Biome as a file (`node_modules/.bin/biome`) with its output dropped, and why the
  workflow runs the script with `node_modules/.bin/tsx` and not through `pnpm`: a package manager
  can print lines of its own.
- **The date is the commit date of `HEAD`** (`git log -1 --format=%cs`), not today's date. A rerun
  on the same commit then writes the same files.
- **The version guard.** The script throws when `package.json` is not at the version of the last
  tag. That happens when a release was written and not committed, or a version was set by hand.
- **The script never commits or tags.** You can run it locally and undo it with git.

`pnpm release --dry-run` prints the changelog section and the JSON entry to stderr, the version
to stdout, and writes nothing. Use it to see what the next merge will make.

### The version in the app

`vite.config.ts` reads `version` from `package.json` and defines `import.meta.env.VITE_APP_VERSION`.
`APP_VERSION` in `src/update/const.ts` is the one place the app reads it. The release commit sets
`package.json` and adds the same version to `releases.json`, and the deploy builds from that
commit, so the running app and its notes always agree.

### Reruns and races

The workflow's part is in `ci-and-deploy.md`. What the script guarantees:

- **Run twice on the same commit, it releases once.** After a release, `HEAD` is the tagged
  release commit, nothing changed since the tag, and the script prints nothing.
- **A deploy that fails after its release was pushed is repaired by rerunning it.** The release is
  already on `main`; the rerun makes none and deploys that one. The next push deploys only if it
  makes a release of its own.
- **Two merges close together** are handled by the workflow: it works the release out again from
  `origin/main` as it is at that moment.

### The first release of a new app

1. Set `"version": "0.1.0"` in `package.json`.
2. Write `public/releases.json` with one entry for 0.1.0, and `CHANGELOG.md` with an introduction
   and a `## 0.1.0 (<date>)` section. The reference's two files show the shape.
3. Create `changelog/pending/.gitkeep`, and beside it this branch's own notes file with the one
   line `Internal`: the branch changes the app, so `pnpm release:check` asks for one. Before the
   repository has a remote the check has no `origin/main` to compare with: pass `--base main`.
4. Commit, then tag that commit and push the tag:

   ```sh
   git tag v0.1.0
   git push origin v0.1.0
   ```

**Which commit, when the work goes through a pull request:** the merge commit on `main`, not the
commit on the branch. Merge the pull request that brings these files, then `git switch main`,
`git pull`, and tag there, before the next pull request merges. If another one merged first, name
the commit: `git tag v0.1.0 <the merge commit of this pull request>`. The script counts every
change after the tag toward the next release, so a tag placed later would leave those changes out
of it. Pushing a tag is a push: ask the owner first.

The first automatic release is then 0.1.1 or 0.2.0. Without the tag the script stops with "no
release tag found". Do not backfill older versions.

### The tests

- `scripts/release/__tests__/util.test.ts`: the parsing and the rules, without git.
- `scripts/release/__tests__/rehearsal.test.ts`: both scripts through every case, in a scratch
  repository in the temp folder. A minor, a patch, an internal change, a direct push, a change
  outside the app, a new dependency, several branches in one release, a second run, a release
  written and not committed, `--major`, `--dry-run`, a broken notes file, no tag, and the check's
  own cases.
- `scripts/release/__tests__/workflow.test.ts`: the four multi-line shell steps of the deploy
  workflow, read from the YAML and run with bash against a bare remote (see `ci-and-deploy.md`).

The scratch repositories are sealed off from your machine
(`scripts/release/__tests__/util/scratch.ts`): no global git config, a fixed date, and
`GIT_CEILING_DIRECTORIES`, so git never finds the repository the tests run in.

### What is still open

These are known and were not decided. Say so if the owner asks; do not build an answer on your
own.

- **Bursts.** One release for each merge means a morning of merges is a morning of updates. In
  xcats one batch made nine releases in about seventy minutes, each offered to every user. Whether
  a batch should make one release is the owner's call.
- **Minor versions climb fast,** since every "New" note is a minor: 0.1.0 to 0.11.0 in three days.
- **A stack of internal pull requests makes patch releases with no notes,** each shown as "Small
  fixes and improvements."
- **`public/releases.json` only grows,** and the app fetches all of it for each update. At a few
  hundred bytes a release that is fine for years.
- **The release commit gets no CI run.** It is pushed with the workflow's own token, and such a
  push starts no workflow.
- **Protecting `main`.** The workflow pushes to it. A protected `main` needs an exception; see
  `ci-and-deploy.md`.

### What was set aside

| Alternative | Why not |
| --- | --- |
| An AI step in CI that writes the notes from the diff | Rule 6: it needs an API key in CI, and what it writes ships unreviewed |
| A version bump in each pull request | Rule 2: parallel pull requests claim the same number and conflict |
| One shared changelog file that each pull request edits | The same conflict. One file for each branch never collides |
| Squash merges | Rule 10 |
| No file for a change with nothing to announce | The check could not tell "nothing to say" from "forgot". `Internal` makes it a choice |
| Releasing by hand with a command | The owner asked for a version on every merge, automatically |

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| Path under `reference/` | Take it | What to read it for |
| --- | --- | --- |
| `changelog/README.md` | Changed: the example notes | The guide a branch author reads: the note format and how to write one |
| `changelog/pending/.gitkeep` | As it is | Keeps the folder when it is empty |
| `scripts/release/release.ts` | As it is | The release: version, both changelogs, `package.json`, stdout |
| `scripts/release/check.ts` | As it is | The pull request check |
| `scripts/release/const.ts` | Changed: `APP_PATHS`, when your app is made from other paths | `APP_PATHS`, the note limits, the changelog sections, the tag pattern |
| `scripts/release/util.ts`, `scripts/release/types.ts` | As it is | `parseNotes`, `changesApp`, `bumpFor`, the changelog text |
| `scripts/release/repo.ts` | As it is | The git calls: the last tag, the changed files, the pending notes |
| `scripts/release/__tests__/rehearsal.test.ts`, `scripts/release/__tests__/util.test.ts` | As it is | The rehearsals in scratch repositories |
| `scripts/release/__tests__/util/scratch.ts` | Changed: the temp folder's name | The scratch repository |
| `scripts/release/__tests__/workflow.test.ts`, `scripts/release/__tests__/util/workflow.ts` | As it is | The workflow's steps, run in a test. They wait for steps 13 and 14 |
| `public/releases.json`, `CHANGELOG.md` | As a model | The two changelogs, as they are before the first automatic release |
| `package.json` | Not taken: pnpm writes yours | The scripts `release` and `release:check`, and the version |
| `vite.config.ts` | Not taken: the scaffold wrote yours | How the version gets into the app |
| `src/vite-env.d.ts` | Changed: with one language, without `VITE_DRAFT_LANGUAGES` | The type of `VITE_APP_VERSION` |
| `src/update/const.ts`, `src/update/types.ts`, `src/update/util.ts` | As it is | `NOTE_KINDS`, the shape of a note, `mergeNotes`: the release script reads all three |
| `.github/workflows/ci.yml`, `.github/workflows/deploy.yml` | As it is | Where the check and the release run |
| `AGENTS.md` | As a model | "Releases and deploys": what an app tells its agents |

## What broke before

| Symptom | Cause | The rule that prevents it |
| --- | --- | --- |
| Every user was offered an update after a push that changed only docs | Every merge was deployed, and every build differs | Rule 1 and rule 7: nothing in `APP_PATHS`, no release, no deploy |
| A pull request changed the app and told users nothing | Agents forget the note | `pnpm release:check` in CI, on every pull request; `Internal` when there is nothing to say |
| Eleven CI runs failed at the format check | Biome also formats Markdown, and docs were committed unformatted | Rule 12 for what the script writes. For your own files, run `pnpm format` before you commit |
| The workflow could read the wrong text as the version | `pnpm --silent` can still print, for example an install | Rule 11: `node_modules/.bin/tsx` directly; only the version on stdout |
| The pending folder vanished after a release | git keeps no empty folders | `changelog/pending/.gitkeep`, which the script leaves |
| A release would have counted the same changes twice | A release was written and not committed, so `package.json` was ahead of the tag | Rule 13: the script refuses |
| The script found no last version | No release tag in a new repository, or a clone without tags | Rule 14, `fetch-depth: 0`, and an error that says what to do |
| The changelog had one line for a whole pull request | Squash merge | Rule 10 |
| A change never reached users | Its path was not in `APP_PATHS`, so it made no release | Rule 8. No check can find this; it is a list to keep |
| A deploy failed after its release was pushed, and the next push deployed nothing | The next push only deploys when it makes a release | Rerun the failed run |

## What to re-check because tools change

Last verified here: Node 24, `tsx` 4.23.16, Biome 2.6.12, git as installed, December 2026.

- **That the repository merges with merge commits.** Before the first pull request, and whenever
  merges look wrong in the changelog:

  ```sh
  gh api repos/<owner>/<repo> \
    --jq '{allow_merge_commit, allow_squash_merge, allow_rebase_merge}'
  gh repo edit <owner>/<repo> --enable-merge-commit --enable-squash-merge=false
  ```

- **That Biome still formats what the script writes.** After a Biome upgrade run the rehearsals
  and the format check:

  ```sh
  pnpm test scripts/release
  pnpm format:check
  ```

- **`APP_PATHS` against the build.** After any change to `vite.config.ts`, the build script or the
  deploy step, ask what the build now reads and compare with the list.
- **What the next release would be,** before a merge you are unsure about:

  ```sh
  git fetch --tags origin main
  pnpm release --dry-run
  ```

- **`git describe` and the tag pattern.** If the app ever gets tags that are not releases, check
  that `RELEASE_TAGS` in `scripts/release/const.ts` still matches only releases.
- **The Conventional Commit types** in `COMMIT_SECTIONS`. A type that is not listed lands under
  "Other". Add it when you see one there.

## Where it came from

- The owner's brief, xcats, 22 December: two changelogs, a version on every merge, a deterministic
  script for the version, notes written with an agent's help.
- The scripts, the note format, `release:check`, merge commits, the first tag, no version for a
  change outside the app: xcats PR #79. The sheet that shows the notes: xcats PR #80.
- No deploy without a release: xcats PR #81.
- lembrar has no version, tag or changelog. It tried deploys driven by a hand-run release command
  for two days and went back to deploying every merge.
- New in the reference app: the guard that refuses to run when `package.json` and the last tag
  disagree; Biome run as a file with its output dropped; the lockfile always counts (xcats had an
  exception for a second workspace).

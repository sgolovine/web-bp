# Releases

Every merge to `main` that changes the app becomes a release. The deploy workflow works out the version with `pnpm release`, commits and tags it, then deploys. Nobody sets a version by hand.

There are two changelogs:

- **For users:** `public/releases.json`, made from the notes each pull request adds here. The update sheet and the Info screen show them.
- **Technical:** `CHANGELOG.md`, made from the commit messages.

## Write the notes

A pull request that changes the app adds one file, `changelog/pending/<branch>.md`, named after its branch without the `feat/` part. `pnpm release:check` fails without it.

```md
## New

- Sort your items by name or by date.

## Improved

- A new item has a screen of its own.

## Fixed

- The list now fills the screen on desktop.
```

Use only the headings you need, with up to 5 notes of up to 100 characters, one line each. If users won't notice the change, the whole file is one line instead. A reason after a colon is optional:

```md
Internal: refactor of the item list.
```

Write for someone who uses the app and has never seen the code:

- Say what they can now do, or what no longer goes wrong. "Sort your items by name", not "Add a sort param to the Items route".
- Use the names on the screen: Home, Items, Menu, Appearance.
- Compare with `main`, not with your last commit. A bug you made and fixed in the same pull request is not a note.
- Leave out refactors, tests, tooling and docs. Mention speed only if a user would feel it.
- **New** is something they couldn't do before. **Improved** is something they could, now better. **Fixed** was broken.
- Put the most important note first. If later work on the branch changes what users get, update the file.
- The notes are in English only, in every language of the app.

## How the version is picked

| Merged since the last release                                                         | Version                                                    |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Any "New" note                                                                        | Minor: 0.4.2 to 0.5.0                                      |
| Any other change to the app, direct pushes included, or an "Improved" or "Fixed" note | Patch: 0.4.2 to 0.4.3                                      |
| Only docs, CI, tests or tooling                                                       | No release and no deploy; the commits go into the next one |
| The Deploy workflow run by hand with "major" ticked                                   | Major: 0.4.2 to 1.0.0                                      |

"The app" is what `APP_PATHS` in `scripts/release/const.ts` lists, plus the dependencies and the `build` script in `package.json`, and the lockfile. A release with no notes at all (every file said `Internal`, or a direct push) still updates every user: the update sheet then says "Small fixes and improvements."

The last version is the newest tag of the form `v` and a number (`v0.4.2`) that `main` descends from, and `package.json` must agree with it, so:

- A new repository needs one tag before its first release: `git tag v0.1.0` on the commit whose `package.json` says `0.1.0`, pushed with `git push origin v0.1.0`.
- Fetch tags before you run the script yourself. `pnpm release --dry-run` prints the next release without writing anything.

If a deploy fails after its release was made, rerun it: the release is already on `main`, so the rerun makes none and deploys that one. The next push only deploys when it makes a release of its own.

Merge pull requests with a merge commit. A squash leaves the technical changelog one line per pull request, and can bring back the notes of a stacked pull request that were already released.

## The scripts

`scripts/release/release.ts` only writes files and prints the version: the workflow (`.github/workflows/deploy.yml`) does the commit, the tag and the push. `scripts/release/__tests__/rehearsal.test.ts` runs both scripts through every case in a scratch repository, so `pnpm test` covers them.

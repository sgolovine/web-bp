# web-bp: agent instructions

web-bp is the owner's guidance for building their personal web apps: mobile-first apps that are
installed from the browser, keep everything on the device, and are hosted as static files on
Cloudflare Pages. It holds guides (`docs/`) and one small working app that shows every pattern
(`reference/`). It was written from two real apps, lembrar and xcats, so that the next app starts
with what they learned and the owner does not have to correct the same things again.

This file has two parts. **Part 1** is for an agent that is building or fixing an app and came
here for guidance. That is almost every reader. **Part 2** is for an agent that was asked to
change web-bp itself.

# Part 1: Using web-bp

## The one rule

**web-bp is guidance, not a template. The versions and the project's skeleton always come from
today's scaffold. Never start an app from a copy of `reference/` or of a folder inside it, never
copy its `package.json`, `pnpm-lock.yaml` or `node_modules`, and never install a version because
the reference has it.**

Starting from a copy looks faster and costs more:

- A copied project carries its old versions into the new app. The versions in `reference/` are
  what was current in December 2026, and they are older every day this is read. The component
  library alone ships a new beta about every week. A copy starts the new app behind, and the
  first day goes to upgrades with nothing to say which package broke what.
- A copy also brings a whole sample app that has to be found and deleted, and code that nobody
  working on the new app has read.

What to do instead takes a few minutes. A new app gets a plan first, and no command runs before
the owner says go ([docs/start-a-new-app.md](docs/start-a-new-app.md), "Before you start"). Then:

1. **Scaffold fresh,** with the versions current that day:

   ```sh
   pnpm dlx shadcn@latest init -t start -b ui-sdk -p nova -n <name> --no-monorepo --no-rtl --no-pointer -y
   ```

2. **Tidy it,** with the commands in [docs/start-a-new-app.md](docs/start-a-new-app.md), step 1.
3. **Take one pattern at a time,** in the order that guide gives. For each: read its guide, then
   its table of reference files, which marks how every file is taken:

   | Mark | What the file is | What you do |
   | --- | --- | --- |
   | As it is | Nothing of the app is in it | Take the file whole |
   | Changed | The same, but for a named few things: the storage prefix, the app's name, the paths that count as the app | Take it and change those |
   | As a model | The app's own names, texts, screens and data | Write yours after it |
   | Not taken | The scaffold or a tool writes it in your project | Keep yours |

Taking files this way is what the reference is for. More than half of its files hold nothing of
the app, and in a first app built from these guides half the lines were the reference's own:
that is the rule kept, since no version came with them. A file taken as it is must still pass
today's type check, lint and tests in your project. Where a tool's API has moved, the tool's
current docs win and the file changes to fit; the guide's "What to re-check" says where to look.

## How to use it

**You do not need to read this repository.** Read this page, then one guide. For a new app
that one guide is the order of work, and it sends you to each of the others when its step comes.

1. Find your task in the table below and open that guide.
2. Read its rules, then the reference files it names. Each rule comes with its reason, and each
   guide says which details are load-bearing.
3. Take the pattern into your own project, each file the way the guide's table marks it.
4. If a tool behaves differently from what the guide says, the tool's current docs win and the
   pattern's intent stays. The guides record a date; tools move.
5. In your report, say what differed, so that web-bp can be corrected.

The request in front of you comes first. Then the `AGENTS.md` of the app you are working in.
Then web-bp. Work in the app's repository, not here: do not edit web-bp while you build an app.
What you find wrong in it goes in your report, and the owner decides what changes here.

## Which guide

| Your task | Open |
| --- | --- |
| Start a new app | [docs/start-a-new-app.md](docs/start-a-new-app.md) |
| Something is broken and you have a symptom | [docs/pitfalls.md](docs/pitfalls.md): search it |
| A tool, a version, or pnpm stopping an install | [docs/stack.md](docs/stack.md) |
| The framework setup, routes, state in the URL, redirects, the error screen | [docs/app-shell.md](docs/app-shell.md) |
| The bottom bar, the header, the desktop drawer | [docs/navigation.md](docs/navigation.md) |
| A new screen, a list, the main button | [docs/screens.md](docs/screens.md) |
| A sheet, a drawer, a dialog, a confirmation, a toast | [docs/sheets-and-dialogs.md](docs/sheets-and-dialogs.md) |
| A layout or touch problem on an iPhone; head tags; the notch; the keyboard | [docs/mobile-and-ios.md](docs/mobile-and-ios.md) |
| Themes, dark mode, colors, fonts, where CSS goes | [docs/styling-and-themes.md](docs/styling-and-themes.md) |
| The Menu, a settings screen, Info, dev tools | [docs/settings-and-info.md](docs/settings-and-info.md) |
| Saving data; the URL or storage or component state | [docs/state-and-storage.md](docs/state-and-storage.md) |
| Installable and offline: manifest, icons, service worker, first-visit page | [docs/pwa.md](docs/pwa.md) |
| Update notices; an update that does not arrive | [docs/updates.md](docs/updates.md) |
| Versions, user notes, changelogs | [docs/releases-and-changelogs.md](docs/releases-and-changelogs.md) |
| CI, the deploy, the Cloudflare Pages setup | [docs/ci-and-deploy.md](docs/ci-and-deploy.md) |
| Lint, format, naming, tests, folders | [docs/code-style.md](docs/code-style.md) |
| A second language; texts | [docs/i18n.md](docs/i18n.md) |
| Speed; the performance gate | [docs/performance.md](docs/performance.md) |
| How to plan, ask, and report to the owner; their UI taste | [docs/working-with-the-owner.md](docs/working-with-the-owner.md) |

[docs/README.md](docs/README.md) has the same map with the reference files to read for each task.

## Three things that hold for every task

- **The owner has a way of working.** A change goes through a worktree, a branch and a pull
  request. Anything structural gets a plan first. A question carries a recommendation and what
  you will do if no answer comes. A report says what was checked and what was not. If you have
  not worked with them before, read
  [docs/working-with-the-owner.md](docs/working-with-the-owner.md) once.
- **Nobody can test on an iPhone.** The owner's real device is an iPhone with the app installed,
  and every agent tests in desktop Chromium. The bugs that cost the most showed only on the
  phone. Use the iOS patterns as they are, do not change one you cannot test, and say in your
  report what was not checked on a device.
- **Look at it.** A change to the UI is seen in a browser at 375px and 1280px, in light and in
  dark, before it is called done.

## About `reference/`

`reference/` is a small app named Starter with every pattern in working form: the shell, the
bottom bar, screens, sheets, themes, settings, offline use, updates, releases, the deploy and the
performance gate. Its code is written to be read, with a comment wherever the reason is not
plain. `reference/AGENTS.md` is the model for a new app's own `AGENTS.md`.

You may run it to see a pattern on screen (`pnpm install`, then `pnpm dev`, port 5273). Do not
change it while working on an app.

What is not proven, so that you weigh it rightly: its two GitHub workflows have never run on
GitHub, nothing was deployed to Cloudflare, and it was never opened on a real phone.
[docs/maintaining.md](docs/maintaining.md) keeps the list.

# Part 2: Maintaining web-bp

Read this part only if your task is to change this repository.

## Where things are

| Path | What it is |
| --- | --- |
| `AGENTS.md`, `CLAUDE.md` | This file, and the one line that loads it |
| `README.md` | For a person: what this is, how to use it, what is unverified |
| `docs/` | The guides. `docs/README.md` is the index. The file names are fixed: other files link to them |
| `reference/` | The reference app, a project of its own with its own `AGENTS.md`, `package.json` and checks |
| `skills/web-bp/SKILL.md` | The skill that sends an agent here from another project. The owner installs it; do not install it yourself |

## The rules

1. **`reference/` must keep passing its checks.** Every guide points into it. Before you commit a
   change there, run every check in `reference/AGENTS.md`, from inside `reference/`, and look at
   the result in a browser.
2. **A guide and its reference code change together,** in one commit or one pull request. If you
   change a pattern, change its guide, its row in `docs/pitfalls.md` and, when agents must follow
   it, `reference/AGENTS.md`. A file added to `reference/` gets a row in its guide's table of
   reference files, with its mark.
3. **Write down only what you ran.** A version or a command in a guide means it was run on the
   date given. What could not be verified is said in the text and listed in
   `docs/maintaining.md`.
4. **Versions are a record, not a target.** Upgrade the reference app to renew the record
   (`docs/maintaining.md` says how). Nothing here becomes a reason to copy its package file.
5. **A correction from the owner goes in four places:** the guide, the reference code,
   `docs/pitfalls.md`, and `docs/working-with-the-owner.md` when it is about how they work.
6. **No personal details:** no email address, no account id, no home-directory user name. Write
   "the owner". Do not quote the owner's messages; state the rule and its reason.
7. **Write plainly,** in American English: short sentences, a rule with its reason beside it, the
   exact tag, option or path. `docs/` has no formatter: wrap prose at 100 columns and keep tables
   simple.
8. **Scratch work goes in a folder of your own under `/tmp`,** never in this repository. To try a
   scaffold or a pnpm behavior, do it there.

[docs/maintaining.md](docs/maintaining.md) has the rest: when to re-verify, how, how to upgrade
the reference app, and what is unverified today.

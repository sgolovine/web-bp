---
name: web-bp
description: Consult web-bp, the user's own guidance and reference code for their personal web apps (mobile-first PWAs on Cloudflare Pages, built with TanStack Start, Tailwind and shadcn/ui), before building or fixing one. Use when starting a new web app for the user; when adding or fixing a PWA or offline use, update notices, releases or changelogs, CI or deploys, a bottom bar or other navigation, a new screen or a list, settings or Info screens, sheets and dialogs, themes or dark mode, saved data, routes or state in the URL, lint and code style, a performance check, or i18n in one of their web apps; and when one of their apps has an iOS layout bug or an update that does not arrive.
---

# web-bp

Before you build or fix one of these things in the user's web apps, read what web-bp says about it. web-bp holds the rules with their reasons, the bugs that were already paid for in two real apps, and a small working app that shows each pattern. Its documents call the user "the owner". It is guidance, not a template: a new project is never started from a copy of it.

## The standing rule

Never start an app from a copy of web-bp's `reference/` folder or of a folder inside it, never copy its `package.json`, `pnpm-lock.yaml` or `node_modules`, and never install a version because the reference has it. A copy carries old versions into the new app, and code nobody working on it has read. Scaffold fresh with the versions current that day, then take the patterns one at a time, reading the guide for each. Each guide's table of reference files marks every file: taken as it is, taken and changed in a named few things, a model to write your own after, or not taken because the scaffold or a tool writes it. A file taken as it is must still pass today's type check, lint and tests in the new project; where a tool has moved, its current docs win. `docs/start-a-new-app.md` has the exact commands, and they take a few minutes.

## Find web-bp

1. Use the local checkout if it exists: `~/Projects/web-bp`.
2. Otherwise clone the user's `web-bp` repository from GitHub into a temporary folder. With `gh`, a name without an owner is looked up under the signed-in account:

   ```bash
   gh repo clone web-bp <temporary-folder>/web-bp -- --depth 1
   ```

3. If neither gives you a folder with an `AGENTS.md` and a `docs/`, say so and ask where it is. Do not work from memory of it.

Read web-bp; do not edit it while working on an app. What you find wrong in it goes in your report, and the user decides what changes there.

## Read

1. `AGENTS.md` at its root: what the repository is, and the map from a task to its guide.
2. The one guide in `docs/` for your task: its rules first, then the reference files it names. Do not read the whole repository.
3. With a symptom and no cause, search `docs/pitfalls.md` first.
4. For a new app, `docs/start-a-new-app.md` gives the order of work and sends you to each guide when its step comes.

## Apply

1. Take the pattern into the project you are in, each file the way the guide's table marks it, with the project's own names and today's APIs. The user's request and the project's own `AGENTS.md` come before web-bp.
2. When a tool behaves differently from a guide, follow the tool's current docs and keep the pattern's intent. The guides record a date; tools move.
3. No agent can test on an iPhone. Use the iOS patterns as they are, do not change one you cannot test, and say what was not checked on a device.
4. In your final report, name the guide you followed and anything in it that did not match what you found, so web-bp can be corrected.

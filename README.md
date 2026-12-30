# web-bp

Guidance and reference code for building personal web apps with coding agents: mobile-first apps
that install from the browser, work offline, keep their data on the device, and deploy to
Cloudflare Pages.

It was written from two real apps, lembrar and xcats. Everything that took more than one try
there (the gap under the bottom bar on iPhone, updates that never arrived, fourteen failed
deploys, languages added after the fact) is written down here with its cause and the rule that
prevents it, so the next app starts with it.

**It is guidance, not a template.** Nobody clones it to start an app. An agent scaffolds a fresh
project with the versions current that day, then takes one pattern at a time: it reads the
pattern's guide, and the guide's table says which reference files to take as they are, which to
take and change in a few named things, and which are only a model for the app's own. No
`package.json` and no lockfile is ever copied. A cloned project would carry December 2026 into
every new app.

## What is in it

| Path | What it is |
| --- | --- |
| `AGENTS.md` | Where an agent starts: what this is, the one rule, and which guide to open for which task |
| `docs/` | Twenty guides, one per topic. `docs/README.md` is the index |
| `reference/` | Starter, a small app with every pattern working, and its own checks. Written to be read |
| `skills/web-bp/SKILL.md` | A skill that sends an agent here from any other project |

Three guides worth knowing by name:

- [docs/start-a-new-app.md](docs/start-a-new-app.md): the order of work for a new app, with the
  exact commands, and what you have to set up yourself before the first deploy.
- [docs/pitfalls.md](docs/pitfalls.md): one table of everything that broke, searchable by
  symptom.
- [docs/working-with-the-owner.md](docs/working-with-the-owner.md): how you work with agents and
  what you expect back, so a new agent does not have to be told.

## Using it with an agent

**With the skill installed,** ask as you normally would: "start a new app called Foo", "add an
update notice", "there is a gap under the bottom bar on my iPhone". The skill tells the agent to
read `AGENTS.md` here and then the one guide for the task.

**Without the skill,** point the agent at it once:

> Read `~/Projects/web-bp/AGENTS.md` first, then the guide it names for this task.

**To change web-bp itself,** open an agent in this repository. Part 2 of `AGENTS.md` and
[docs/maintaining.md](docs/maintaining.md) say how: the reference app must keep passing its
checks, and a guide and its code change together.

When an agent reports that a guide did not match a tool, that is the signal to update web-bp.
The tools move; the UI SDK ships a beta about every week.

## Installing the skill

The skill is in this repository. On 30 December 2026 it was not installed anywhere. Two ways to
install it:

1. **A link,** so the skill stays here and changes with the guides. One link for each folder
   your agents read skills from, the same way your other skills are linked:

   ```sh
   ln -s ~/Projects/web-bp/skills/web-bp ~/.claude/skills/web-bp
   ln -s ~/Projects/web-bp/skills/web-bp ~/.agents/skills/web-bp
   ```

2. **Through your skills repository,** if you would rather have the tool that distributes your
   skills handle it: copy `skills/web-bp/` into that repository's `skills/` folder and sync. Then
   there are two copies, and the one here is the source.

The skill looks for a checkout at `~/Projects/web-bp` first, and otherwise clones your `web-bp`
repository from GitHub. For the second to work, `main` has to be pushed. On 30 December 2026
that repository was empty.

## Status

As of 30 December 2026. When that date is more than two months back, run the quick check in
[docs/maintaining.md](docs/maintaining.md) before the next app is started from here: it takes
about ten minutes and says whether the guides still match the tools.

**What passes**

- The reference app, installed clean on Node 24 with pnpm 12: lint, format, type check, the
  language check, 287 unit tests, the build with no warning, 13 scenarios of updates and offline
  use in Chromium, and the performance gate.
- The release scripts and the four multi-line shell steps of the deploy workflow, run locally in
  scratch git repositories, with a rehearsal of a release from the first tag on.
- The scaffold command and the whole tidy-up in `docs/start-a-new-app.md`, run in an empty
  folder: it ends with a project that installs, type-checks, lints and builds.
- One trial port: an agent that had only this repository built a small app through steps 1 to 12
  of that guide, and ended with its checks green. What it stumbled on is written into the guides.
- The reference app was looked at in headless Chromium at 375px and 1280px, in light and in dark.

**What nobody has verified**

- **No workflow has run on GitHub.** `ci.yml` and `deploy.yml` are written and their steps were
  rehearsed locally. Their first run in a real app is their first real test.
- **Nothing was deployed to Cloudflare.** No Pages project, no token, no upload. The build was
  served only with Wrangler's local Pages server.
- **Nothing was opened on a real iPhone.** Not the reference app, not an install, not an update.
  What the guides say about iOS comes from code that ran on a phone in lembrar and xcats, and
  each guide says which.

Also open: the Portuguese texts were not read by a fluent reader, no screen reader was run, Node
26 was not tried, and steps 13 to 16 of `docs/start-a-new-app.md` (CI, the deploy, the
performance gate) were never carried out as a port into a fresh project.
[docs/maintaining.md](docs/maintaining.md) keeps the full list, and says who can close each
item. Most of them close by themselves the first time a real app is built from this.

**What waits for you**

The same guide has a second list, "Waiting for the owner": questions the two apps did not answer,
each with what the guides do meanwhile. Where the review recommended an answer, the guides now
state it as the default and say that you have not confirmed it. The ones a new app meets first:
whether Safari 17 is the oldest browser your apps must work in; a first section with screens
below it getting a path of its own, with `/` redirecting there; an app with one language taking
no language chooser, and one with one theme no Theme group; and the one rule as it now reads,
with the marks that say which reference files are taken as they are.

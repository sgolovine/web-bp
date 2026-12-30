# The guides

Find the task you arrived with, open the one guide beside it, and read the reference files that
guide names. You do not need to read the others.

Two guides are read before the others, depending on why you are here:

- **Starting an app:** [start-a-new-app.md](start-a-new-app.md). It gives the order and sends you
  to each guide when its step comes.
- **Something is broken:** [pitfalls.md](pitfalls.md). Search it for a word from what you see.

**The standing rule.** These guides and the code in `reference/` are guidance, not a template.
The versions and the project's skeleton come from today's scaffold. Never start from a copy of
`reference/` or of a folder inside it, and never copy its `package.json`, `pnpm-lock.yaml` or
`node_modules`: a copy carries old versions into the new app. The reference's files are taken one
pattern at a time, after that pattern's guide, the way the guide's table marks each: as it is,
changed in a named few things, as a model for your own, or not taken. A file taken as it is must
still pass today's checks in your project. [start-a-new-app.md](start-a-new-app.md), "Where the
line is", has the rule in full, and what to run.

## By task

Paths are under `reference/`, the model app.

| You are asked to… | Guide | Read these reference files first |
| --- | --- | --- |
| Start a new app | [start-a-new-app.md](start-a-new-app.md) | `AGENTS.md`, the model for the new app's own |
| Choose, add or upgrade a tool; get past a pnpm error | [stack.md](stack.md) | `pnpm-workspace.yaml` |
| Set up the framework; add a route; put view state in the URL; move a screen; fix a hydration error; show something when a route throws | [app-shell.md](app-shell.md) | `vite.config.ts`, `src/routes/__root.tsx`, `src/routes/_app.tsx`, `src/ui/util/search.ts`, `src/ui/error-screen.tsx` |
| Build or change the bottom bar, the header or the desktop drawer; add a section | [navigation.md](navigation.md) | `src/ui/const/sections.ts`, `src/ui/section-nav.tsx`, `src/ui/app.tsx` |
| Add a screen: a hub, a screen below it, a full-screen task; a list; the main button | [screens.md](screens.md) | `src/ui/sub-screen.tsx`, `src/ui/screen-header.tsx`, `src/ui/rows.tsx`, `src/ui/action-bar.tsx`, `src/ui/big-button.tsx`, `src/ui/items.tsx`, `src/ui/new-item.tsx` |
| Add a sheet, a drawer, a dialog, a confirmation or a toast | [sheets-and-dialogs.md](sheets-and-dialogs.md) | `src/components/ui/drawer.tsx`, `src/ui/responsive-sheet.tsx`, `src/ui/confirm.tsx`, `src/ui/confirm-trigger.tsx` |
| Fix a layout or touch problem on an iPhone; write the head tags; handle the notch or the keyboard | [mobile-and-ios.md](mobile-and-ios.md) | `src/routes/__root.tsx`, `src/css/index.css`, `src/ui/util/device.ts` |
| Add a theme or a color; set up dark mode; add a font; decide where CSS goes | [styling-and-themes.md](styling-and-themes.md) | `src/css/index.css`, `src/themes/`, `src/store/appearance.ts`, `src/ui/theme-color-meta.tsx` |
| Build the Menu, a settings screen, the Info screen or the dev tools | [settings-and-info.md](settings-and-info.md) | `src/ui/menu.tsx`, `src/ui/appearance.tsx`, `src/ui/confirmations.tsx`, `src/ui/info.tsx`, `src/ui/dev-tools.tsx` |
| Save something; decide between the URL, storage and component state; change a saved shape | [state-and-storage.md](state-and-storage.md) | `src/store/const/storage-keys.ts`, `src/store/util/`, `src/store/items.ts`, `src/store/settings.ts` |
| Make the app installable and usable offline; change the manifest or an icon; build the first-visit page | [pwa.md](pwa.md) | `scripts/build-sw/`, `public/manifest.webmanifest`, `src/ui/first-visit.tsx`, `src/ui/landing/` |
| Tell users about a new version; fix an update that does not arrive | [updates.md](updates.md) | `src/pwa.ts`, `src/update/`, `src/ui/update-prompt.tsx`, `src/ui/update-sheet.tsx`, `scripts/check-updates/` |
| Set up versions, user notes and the changelogs; write the note for a pull request | [releases-and-changelogs.md](releases-and-changelogs.md) | `changelog/README.md`, `scripts/release/`, `public/releases.json` |
| Add CI or the deploy; set up Cloudflare Pages; fix a failing workflow | [ci-and-deploy.md](ci-and-deploy.md) | `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `infra/pages/_headers` |
| Set up lint and format; name or place a file; write a test | [code-style.md](code-style.md) | `biome.json`, `biome-plugins/`, `tsconfig.json`, `vitest.config.ts` |
| Add a language; move text into translations | [i18n.md](i18n.md) | `src/i18n/`, `scripts/i18n/`, `i18next.config.ts` |
| Check that a change did not make the app slower; add a journey; fix a slow screen | [performance.md](performance.md) | `scripts/perf/` |
| Plan work, ask a question, report, or choose how a screen should look | [working-with-the-owner.md](working-with-the-owner.md) | none: it is about the person |
| Find the cause of a bug from its symptom | [pitfalls.md](pitfalls.md) | the guide in the row you find |
| Update web-bp itself, or record a correction from the owner | [maintaining.md](maintaining.md) | `AGENTS.md` and the checks it lists |

## By symptom

The full table is [pitfalls.md](pitfalls.md). The ones that are asked about most:

| You see | Go to |
| --- | --- |
| A gap under the bottom bar in the installed iPhone app | [mobile-and-ios.md](mobile-and-ios.md), "The status bar trap" |
| An update that never shows in the installed app | [updates.md](updates.md), "Debug: the update never shows" |
| `ERR_PNPM_IGNORED_BUILDS`, in an install or in a deploy | [stack.md](stack.md), "pnpm 12: three rules that stop a scaffold" |
| A white flash on load in dark mode | [styling-and-themes.md](styling-and-themes.md), "Saving and the first paint" |
| React error #418 or #422 on load | [app-shell.md](app-shell.md), rule 3 |
| A blank page offline, or a screen that opens offline only after a visit | [pwa.md](pwa.md) |
| A sheet behind a dialog, or a dialog too high on iPhone | [sheets-and-dialogs.md](sheets-and-dialogs.md) |
| A deploy workflow that fails on every run | [ci-and-deploy.md](ci-and-deploy.md) |

## Every guide

| Guide | What it holds |
| --- | --- |
| [start-a-new-app.md](start-a-new-app.md) | The order of work for a new app: what to ask, the scaffold command, the tidy-up, the patterns in order, what the owner sets up outside the repository, what done means |
| [stack.md](stack.md) | Each tool, why it was chosen, what was set aside, the version last verified, what is moving, how to check it again. The pnpm 12 rules |
| [app-shell.md](app-shell.md) | TanStack Start in SPA mode, the root route's rules, the gates, routes, search params, redirects, the error screen, scroll |
| [navigation.md](navigation.md) | The bottom bar in full, the desktop drawer, the sections table, the header |
| [screens.md](screens.md) | Hub, sub-screen, full-screen task; the big button; rows; words on screen; layout that does not move; the full-height page |
| [sheets-and-dialogs.md](sheets-and-dialogs.md) | The vaul wrapper, the responsive sheet, confirmations and their switches, toasts |
| [mobile-and-ios.md](mobile-and-ios.md) | Head tags, safe areas, the status bar trap, the keyboard, tap and hover rules, input zoom, reduced motion, storage on iOS, a checklist for a real device |
| [styling-and-themes.md](styling-and-themes.md) | Tailwind v4, tokens, where CSS lives, the OKLCH themes, the three modes, `theme-color`, fonts |
| [settings-and-info.md](settings-and-info.md) | The Menu section, row components, Appearance, Info, the dev tools |
| [state-and-storage.md](state-and-storage.md) | What goes in the URL, in storage and in component state; the storage pattern |
| [pwa.md](pwa.md) | The manifest, icons, the service worker build, what is cached, install, the first-visit page |
| [updates.md](updates.md) | Finding, announcing and applying an update; the update sheet; the browser check; the four rounds it took |
| [releases-and-changelogs.md](releases-and-changelogs.md) | User notes, the version rules, the release script, both changelogs |
| [ci-and-deploy.md](ci-and-deploy.md) | Both workflows line by line, the Cloudflare and GitHub setup, headers, the failures that were hit |
| [code-style.md](code-style.md) | Every rule with its reason, what lint holds and what `AGENTS.md` holds, folder layout, tests |
| [i18n.md](i18n.md) | The i18n foundation, and how to add a language |
| [performance.md](performance.md) | The performance gate, adding journeys, when it runs, and the rendering lessons from xcats |
| [working-with-the-owner.md](working-with-the-owner.md) | How the owner works with agents, what they expect back, their UI taste in rules, what they push back on |
| [pitfalls.md](pitfalls.md) | One table of everything that broke: symptom, root cause, the rule that prevents it, the guide |
| [maintaining.md](maintaining.md) | Keeping web-bp true: re-verifying versions, updating the reference app, recording a correction, what is unverified |

## How a guide is laid out

Each guide about a part of the app has the same sections, so you can go straight to the one you
need. (Five guides are laid out for their own job instead: `start-a-new-app.md`, `stack.md`,
`working-with-the-owner.md`, `pitfalls.md` and `maintaining.md`.)

1. **What it is and when you need it.**
2. **The rules,** each with its reason. If you read one section, read this.
3. **How it works,** with the load-bearing details called out.
4. **Reference files,** as paths under `reference/`, each marked with how it is taken.
5. **What broke before,** and the rule that now prevents it.
6. **What to re-check because tools change.**
7. **Where it came from:** which app, which pull request.

When a guide and today's tool disagree, the tool's current docs win and the pattern's intent
stays. Say what differed in your report.

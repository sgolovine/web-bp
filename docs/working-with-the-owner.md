# Working with the owner

The owner builds small web apps with coding agents, many threads a day. This guide says how they
work with an agent and what they expect back, what they like on screen, and what they correct. It is
drawn from about a month of their work on two apps, lembrar and xcats, and from the skills they
wrote for their agents.

Read it before your first task for them, and again before you write a plan or a final report.

## How to read this guide

- **Firm** means the owner stated the rule, or corrected its absence more than once. Follow it
  without asking.
- **Inference** means a pattern read from what they did. It is marked each time. Follow it by
  default, and drop it the moment the owner says otherwise.
- **Counts** ("4 times in one day") show weight. They come from chat logs and are lower bounds.
- **Silence is not a preference.** Some things were put to the owner and got no reply. They are
  listed near the end, so that nobody cites them as rules.

Whose word wins: first the request in front of you. Then the app's `AGENTS.md` and the skill the
owner invoked (`wt`, `autonomous-development`, `merge-manager`), each for what it covers; where the
two differ, the skills themselves say the repository's rules win. Then this guide.

## Before you start

**Firm**

- **A change goes through a worktree, a branch and a pull request.** This is their default way to
  change code and it should not need saying. They invoked their worktree skill at least 28 times in
  64 sessions. When they forgot, the agent worked in the main checkout and they had to send a second
  message asking for a branch and a pull request (at least 6 times). Twice they stopped a prompt
  after a second to send it again through the skill.
- **Leave their checkout as it is.** No stash, reset, clean or branch switch there. They keep
  uncommitted work in it (seen 4 times), and your worktree goes outside the repository.
- **Work on `main` only when they say so.** They do say it, when they want to watch small changes
  land (3 times in one week in lembrar). Then: one commit per ask, only your own paths, pushed when
  they ask. Never choose this mode yourself.
- **Plan first for anything structural, any new feature, and any fix that already failed once.** A
  plan means no code. Wait for the go-ahead. They asked for this at least 6 times in lembrar, 5
  times in three days of xcats and about a dozen times after. Both times they asked for an
  investigation before a fix, an earlier fix had not worked.
- **Find out what other threads are doing, without asking the owner, and plan around it.** They
  typed this instruction by hand 5 times before building it into their skill. Do not duplicate work
  in flight, keep edits to shared files small, and never touch another thread's branch or worktree.
- **Copy from where it already works before you design anything.** Twice they pointed an agent at
  their other app, where the problem was already solved, before it could design an answer of its
  own. This repository exists for that reason: read the guide for your topic and the reference files
  it names first.
- **Use the model they name for the job.** They choose a model per role (at least 8 times in xcats,
  also in lembrar): the strongest for research, ideas and review, a cheaper one for building,
  sometimes another family for copy. Do not swap one for another.

**Inferences**

- *Inference:* a request is short, one to ten lines, often with a phone screenshot that points at
  the thing. It has no acceptance criteria and no file paths. Read the image. Work out what done
  means and state it in your plan or your first reply, so a wrong reading surfaces before the work.
- *Inference:* small visual polish needs no plan. They ask for one small thing at a time and judge
  it on screen. Do it, show it, commit it.
- *Inference:* a question about what something is for usually comes before a request to remove or
  simplify it. Answer the question plainly, including whether the thing is needed. Do not start
  changing code in reply to a question.
- *Inference:* a tag in square brackets that names a layout (desktop, mobile) bounds the change.
  Leave the other layout alone.

## Plans and options

**Firm**

- **For a matter of taste, show several options and let them pick.** Five designs for one screen, at
  least five prototypes of another, ten wordings of one line, a sample sheet before a full set, a
  mockup at phone and desktop width before a build (about 5 such requests in xcats). Do not build
  your favorite first.
- **Show options as one page they can look at:** a self-contained HTML page with every option at
  phone and desktop width, using real data, not placeholder text. Mark the one you recommend and say
  why in a line.
- **They do pick against the recommendation** (at least 3 times). Present every option fairly, and
  do not start building the one you prefer.
- **Simplest version first.** Single choice before multiple choice, one language before many, no
  extras. When a plan grew past the request they cut it back to the request.
- **Split large work into pull requests in the plan,** and say which depend on which. They ask for
  parallel work where it is possible and stacked pull requests where one needs another.
- **Docs are the source; a report is a view.** When a plan is also shown as an HTML report, the
  Markdown that agents will build from must be updated with it. Said once, explicitly.

**Inferences**

- *Inference:* write each decision in a plan as one sentence that stands alone. They answer by
  quoting a line of your plan and adding a few words, so a decision buried in a paragraph can't be
  answered.
- *Inference:* a plan too long to read gets no real review. When they could see one as a page, they
  cut it hard. Keep a plan short, or give it a short summary on top.

## Questions

**Firm**

- **Put your recommendation in every question, and say what you will do if you hear nothing.** A
  bare question with no default goes unanswered: 5 in three days of xcats, 3 on one plan in lembrar,
  and a whole batch another day. Unanswered means your recommendation stands. Then proceed on it,
  and list the defaults you used in your final report.
- **Ask at the start, in the plan, and only what blocks.** Their skills say the same: the smallest
  set of blocking questions, before touching files.
- **Agents propose; the owner decides.** Do not write your own decision into a plan or a document as
  if it were settled. One agent did and was asked what it had done. Another read a pull request
  being marked ready as approval of a translation nobody had checked. Mark an assumption as an
  assumption.
- **Stop and ask before you weaken a safety setting or a check.** If a package manager's release-age
  rule or build-script rule blocks an install, do not change the rule: take what it allows, or ask.
  Never disable a lint rule, skip a check or bypass branch protection to get through. Stated in a
  prompt, in their merge skill and in the reference `AGENTS.md`.

## While you work

**Firm**

- **Commit each coherent step as it is finished,** not everything at the end. Conventional Commits,
  with a subject that makes sense on its own. When agents share a checkout, each stages and commits
  only its own paths.
- **Do not merge.** Opening a pull request is yours; merging is theirs, or their merge skill's when
  they invoke it. Pull requests merge with a merge commit, never a squash: the release script reads
  the commits.
- **Do what was asked, and make that part whole.** No new features and no drive-by refactors. But
  inside the scope of a rework, do not shrink the change to keep the diff small: they said they
  wanted a coherent result even if more code moved.
- **Delete what is not used,** fully: the code, its dependency, its script, its docs, its texts.
  They removed things at least 5 times in xcats and more in lembrar, including whole features days
  after building them. A removed screen leaves a redirect (see [app-shell.md](app-shell.md)).
- **No structure for one consumer.** No package, workspace, wrapper or layer that only one thing
  uses (4 times in lembrar they moved a thing back inside the one place that used it). No dependency
  injection for tests. No file that only re-exports. See [code-style.md](code-style.md).
- **Every routine job is one top-level `pnpm` script,** and a command starts what it needs. They do
  not want to remember a long command or a step to run first (3 times).
- **Scripts are deterministic. Work that needs judgment goes in agent instructions or a skill.** No
  script calls a model, and no model runs in CI. Stated for both apps.
- **Use a proven library over a layer of your own, and the one they name when they name one.** They
  named a drawer library 4 times and asked for standard i18n packages over a one-off. Read the docs
  inside the installed package, not from memory.
- **Record a new rule where the next agent will find it:** in the linter if it can be checked, else
  in `AGENTS.md`. They asked for this at least 3 times, each time so they would not have to say the
  thing again.
- **Nothing posts outward on its own.** No issues, comments or uploads to anyone else's project.
  They removed such an instruction from a third-party skill.
- **American English,** in the app, in comments and in docs. Plain words for users: say what the
  user can do, not the name of the technology.

**Inferences**

- *Inference:* a capability is finished when a fresh agent can use it from one sentence. They
  accepted a tool on exactly that test. So a new script or pattern comes with its line in
  `AGENTS.md`.
- *Inference:* when they say a problem will come back in another form, fix the class, not the
  instance. They turned one slow screen into a request for a performance check for the whole app.
- *Inference:* noise is a defect. A warning on the dev server's start screen was reported as a bug.
  Leave commands quiet when nothing is wrong.
- *Inference:* on these personal apps they often choose speed, and accept a known risk once they
  have been told of it. That choice is theirs. Yours is to tell them, once and clearly.

### Many agents, one machine

Several of their threads run at once, each in its own worktree, on the same computer. These tripped
agents repeatedly (facts from the logs; the rules are inferences):

- Keep scratch files in a folder of your own, not under a fixed name in `/tmp`. One agent ran
  another's script and overwrote its logs.
- Stop only processes you started. A `pkill` by name kills every thread's tests.
- Do not assume a port. Check which one the server took.
- The base branch moves while you work: they merge on GitHub while agents are running. Fetch and
  merge the base before you open the pull request, and run the checks again.
- Run `gh` from inside the repository, and check the directory first: the shell's directory can
  reset between calls. An edit run from the wrong place once blanked a pull request's description.
- In zsh write `${NAME}` before a colon, not `$NAME:`.
- Do not end your turn to wait for someone else's long job. A thread that did never opened its pull
  request.

## When you finish

Your final message is what they read. *Inference:* they read the summary and the screenshots, not
the diff; no thread in the period has a comment on code. So the summary must be complete and true,
and the checks must be real, because nobody else will look.

Finished work comes with the following. Each item is firm unless it says inference.

1. **Where the work is.** The branch, whether it is pushed, the pull request's number and link, the
   worktree's path, and whether it is merged. They asked whether work was on `main` or on a branch 3
   times in one day, and whether a thing was really in the app 3 times in xcats.
2. **A pull request that can be merged.** Not uncommitted changes, and not a branch with no pull
   request: two finished branches sat that way, one for a day and a half until the owner asked about
   it. Say whether it is a draft. Their `autonomous-development` skill opens a draft on purpose, and
   their merge skill skips drafts unless told to include them. *Inference:* when no skill says
   otherwise, open it ready for review.
3. **What was checked, and what was not.** Each command and its result. A check must be run, not
   claimed: they asked for one to be confirmed on the built output. *Inference:* for any UI change,
   say whether it was seen on a real iPhone. No agent has been able to, so the honest line is
   usually that it was not.
4. **Screenshots of anything visible,** before and after, at 375px and 1280px, in the pull request.
   They asked to be shown changes, and it became a standing rule. If the upload fails, say so and
   say where the images are; it failed in 7 pull requests.
5. **What you decided on your own,** set apart from what was asked: deviations from the plan, and
   each default you took for an unanswered question. *Inference,* from one sharp question about an
   agent's own change, and from a report with such a section that drew no complaint.
6. **Known gaps,** and what should happen next.
7. **The next command to run,** if there is one, as a top-level script. *Inference.*
8. **The user note** for a change to the app, in `changelog/pending/<branch>.md`: what changed for
   the user, in words a user would use, nothing about work behind the scenes. See
   [releases-and-changelogs.md](releases-and-changelogs.md).
9. **A way to reach it.** A feature the user can't get to in the app is not done. One was built and
   merged with no link to it.

Keep the message short and lead with the outcome. Put detail a reviewer may want below it.

## UI taste, in rules

Each row is a rule the owner returned to. The last column is the guide that shows how it is built.

| Rule | Weight | Built in |
| --- | --- | --- |
| Phone first, one breakpoint. Design at 375px, then make the desktop layout on purpose | Firm | [navigation.md](navigation.md), [mobile-and-ios.md](mobile-and-ios.md) |
| Desktop may differ from the phone, and is checked. A phone screen stretched wide is not a desktop layout | Firm: 4 corrections, each found after merge | [navigation.md](navigation.md), [screens.md](screens.md) |
| A bottom bar on phones: at most five sections, the last is the Menu, an icon over a one-word label | Firm | [navigation.md](navigation.md) |
| No tabs across the top. Two links side by side at the top are tabs too. A new area is a new screen | Firm: said twice in one day | [screens.md](screens.md) |
| One screen, one job. A section is a hub that leads to its other screens | Firm | [screens.md](screens.md) |
| One primary action, at the bottom, in thumb reach, the same big button everywhere | Firm: 4 times in one day | [screens.md](screens.md) |
| Flat surfaces. No border or card around content on a phone | Firm: 3 times in one day | [screens.md](screens.md) |
| Few words, but always some. No paragraphs on screen. An icon has a label. A dot never stands without words | Firm: several corrections | [screens.md](screens.md) |
| An empty or finished state says what comes next | Firm | [screens.md](screens.md) |
| A list fills the space it has. Never a hard-coded height | Firm: 4 times in lembrar | [screens.md](screens.md) |
| A bottom sheet on phones, a dialog on desktop, from one component. No centered popup on a phone | Firm: 4 times across both apps | [sheets-and-dialogs.md](sheets-and-dialogs.md) |
| No browser `confirm()` or `alert()` | Firm | [sheets-and-dialogs.md](sheets-and-dialogs.md) |
| Nothing moves after an action. A message must not push the buttons | Firm | [screens.md](screens.md) |
| Secondary actions sit behind one menu on phones and in a toolbar on desktop. Less on screen wins; one more tap is fine | Firm: their pick among five designs | [screens.md](screens.md) |
| What can't be undone asks first, and every such question can be turned off | Firm | [sheets-and-dialogs.md](sheets-and-dialogs.md), [settings-and-info.md](settings-and-info.md) |
| A bulk action starts with nothing selected | Firm: said once, plainly | This guide |
| A place in the app is a route. Not a query flag, not a dialog | Firm | [app-shell.md](app-shell.md) |
| View state survives a link, Back and a reload. Old links keep working | Firm | [app-shell.md](app-shell.md), [state-and-storage.md](state-and-storage.md) |
| Dev tools are in every build behind a switch the user turns on. Never by environment. Nothing dev-only among a user's choices | Firm | [settings-and-info.md](settings-and-info.md) |
| An update is a moment to say what changed: a sheet with the new version, the current one and notes for users. The version is visible, and there is a way to check now | Firm: 4 requests in two weeks | [updates.md](updates.md) |
| Light, dark and system modes; color themes that are easy to add | Firm | [styling-and-themes.md](styling-and-themes.md) |
| It feels like an app on an iPhone: no gap under the bottom bar, a tap on the status bar scrolls to the top | Firm: each reported from their phone | [mobile-and-ios.md](mobile-and-ios.md) |
| A reference screenshot shows structure. Keep the app's own colors and look | Firm: said once, plainly | This guide |
| The shortest path to the main action. On a focused task, headers and titles give way to content | Inference, from several lembrar corrections | [screens.md](screens.md) |

**Look at it.** Check every UI change in a browser at 375px and 1280px, in light and in dark, before
you call it done. At 1280px ask a second question, not only "is it broken": does this look made for
this width? Two of the four desktop corrections came after the look-at-it rule existed, because the
screens were not broken, just stretched.

## What they push back on

If you are about to do one of these, stop.

| About to | Seen | Do instead |
| --- | --- | --- |
| Write code before a plan was approved | 11 or more requests to plan first | Plan, wait |
| Change code in the main checkout | At least 6 follow-ups | Worktree, branch, pull request |
| Try a second fix after the first failed | Twice told to investigate first | Find the cause, then plan the fix |
| Ask a question with no default | 8 or more left unanswered | Recommend, proceed, report |
| Report without saying where the work is | 6 questions about it | The list under "When you finish" |
| Add a package, layer or wrapper for one consumer | 6 or more removals | Put it inside its consumer |
| Add a long command or a step to run first | 3 times | One top-level script |
| Leave something unused in the repo | 8 or more removals | Delete it whole |
| Put tabs, borders, paragraphs or a fixed height on a phone screen | See the table above | The rules above |
| Ship a phone layout to desktop unchanged | 4 times | Design the wide layout |
| Use `!important` to beat a component | An audit found most did nothing | A variant; see [styling-and-themes.md](styling-and-themes.md) |
| Grow the scope | Cut back more than once | Offer it as a follow-up |
| Split one small related fix into its own pull request | Once | Keep work that belongs together in one |
| Write British spelling or jargon in user text | Once each, stated as rules | American English, plain words |
| Weaken a check or a safety setting | Stated in a prompt and in a skill | Stop and ask |
| Have a script call a model | Twice, in both apps | A deterministic script, and a skill for the judgment |

## The mistakes that cost the most time

Each of these took several requests to put right. The guide named at the end holds the fix.

1. **Nobody could test on the phone.** The owner's real test is an iPhone with the app installed.
   Every agent tested in a desktop browser. The bugs that took longest showed only on the phone and
   passed there: a gap under the bottom bar (2 reports, and the first diagnosis was wrong), an app
   that froze, dropped frames. Rule: use the patterns in [mobile-and-ios.md](mobile-and-ios.md) as
   they are, do not change one you can't test, and say in every report what was not checked on a
   device.
2. **Updates that did not arrive.** Four rounds of fixes in two weeks, each after a report that
   an installed app kept running old code or said too little about what had changed. Unit tests
   with a fake service worker passed the whole time. Rule: the update flow in
   [updates.md](updates.md), and its check against real builds.
3. **Fourteen failed deploys in a row.** A deploy workflow was merged before the hosting project and
   its secrets existed, untested. It failed 14 times over eleven hours. The same thing had happened
   in lembrar, where they asked twice why builds were failing. Rule: the one-time setup in
   [ci-and-deploy.md](ci-and-deploy.md) comes before the workflow is merged, and a workflow that
   can't pass yet is not merged.
4. **A fix that guessed.** The first fix for the iPhone gap changed how height was measured; the
   cause was a meta tag. The guess cost a round and left a layout change behind. Rule: after one
   failed fix, diagnose first, and say how you will know it worked.
5. **Work that was done but not in the app.** A feature with no way to reach it; a finished branch
   with no pull request; a removal the owner believed had shipped. Rule: the first, second and ninth
   items under "When you finish".
6. **Formatting noise.** A whole-repo reformat merged while other pull requests were open made every
   one of them conflict. An unformatted file on `main` then failed the format check of every pull
   request, and format commands kept touching files a task had not changed. Rule:
   [code-style.md](code-style.md), formatter from the first commit.
7. **Rules given late.** Code style after the app was built: about 2,900 fixes in one pull request.
   Languages after the app was built: eleven pull requests. Rule: both foundations go in at the
   start ([code-style.md](code-style.md), [i18n.md](i18n.md)).
8. **Merging a stack one pull request at a time.** Each merge took 6 to 8 minutes of checks, and
   each made a release. Their answer was to land related pull requests together and check once,
   where the group reaches `main`. This is not yet in their merge skill; see below.

## What changed, and what is not settled

Preferences that changed within the month. Do not take the older form for a rule:

- Many top-level threads became one supervisor with workers.
- A visible row of filters became one menu.
- Dev tools left out of production became dev tools in every build behind a switch.
- A performance check in CI became a check agents run before they finish.
- One pull request per thing, each checked alone, became related pull requests landed together.
- A bottom bar with four items, which an agent had treated as a limit, got a fifth two hours later.

Put to the owner and met with silence or a merge. These are not preferences; if one matters to your
task, ask:

- The drawer library's own README calls it unmaintained.
- The status bar of an installed app is a solid color, the price of a correct layout on iPhone.
- No fix was ever verified on a real iPhone.
- Anyone using the live app can turn on the dev tools and change their own data.
- A translation went live with no fluent reader.
- About 90 lint suppressions stayed after the style cleanup, under an exception policy an agent
  wrote.

Open, with what this repository does meanwhile:

- **`main` or a pull request for small UI polish?** Both happened. Here: a pull request unless they
  say `main`.
- **Draft or ready?** Their skill opens drafts and they then had to ask again. Here: follow the
  skill, and say which it is.
- **Checks when landing a stack.** Said once, not in the skill. Here: follow the skill unless they
  repeat it.
- **How to close the iPhone gap.** A checklist, a simulator, a preview link: never decided. Here:
  say what was not checked.
- **Does "import dependencies directly" cover browser globals?** Never asked. Here: a browser
  object a test must replace may be a parameter with the real object as its default, because both
  source apps still write it that way. See "Tests" in [code-style.md](code-style.md).

## Where it came from

The owner's chats with agents while building lembrar (late November to early December 2026) and
xcats (December 2026), and the text of their skills `wt`, `autonomous-development`, `merge-manager`,
`commit-and-pr` and `clean-code`. Rules marked firm were stated by the owner or corrected repeatedly
in those chats; the app-side rules are also in the reference app's `AGENTS.md`. Nothing here quotes
a message, and the counts are from the logs as read in late December 2026.

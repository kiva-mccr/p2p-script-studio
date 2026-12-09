# P2P Script Studio: project notes for Claude Code

A free, minimalist web app for writing, reviewing and producing educational video scripts. Scripts are
three-column Markdown (dialogue, on screen, images and files) kept in a shared folder (the team uses a Windows mapped
network drive; OneDrive works too) that each person opens through the browser (Chrome and Edge, desktop only). The app
runs from GitHub Pages: no server, no database, no sign-in. The roadmap (steps, status, decisions) is ROADMAP.md: tick
`[x]` there as steps land and keep the IDs stable.

## Run and test
- Svelte 5 + TypeScript, built with Vite. Install: `npm ci`. Run: `npm run dev`.
- Checks: `npm run check` (types), `npm run knip` (dead code, knip.jsonc), `npm test` (Vitest, `tests/unit/`), `npm run e2e` (Playwright, `tests/e2e/`,
  builds and serves the app itself). Playwright is pinned to 1.63.0 to match this container's Chromium.
- svelte-check needs TypeScript 6 (TypeScript 7 is not supported by it yet).
- `.npmrc` skips onnxruntime-node's CUDA download (a dependency of transformers.js, never used by the app): its GPU
  binary went 404 and broke `npm ci` (2026-11-18).
- Live at https://p2p-script-studio.kivamccr.xyz/ (DNS at Cloudflare, a proxied CNAME to kiva-mccr.github.io;
  Cloudflare adds the security headers, SE-4, lib/headers.md; the domain is registered at Hostinger). vite.config.ts `base` is `./`, so a build works at any
  address. `deploy.yml` publishes every push to main that changes code (Pages' source: "GitHub Actions").
- Pushes to main that change only `.md` files or `docs/` skip the workflows; pull requests always run Tests, because
  the main ruleset requires the `test` check (merge only through a PR, no force-push or deletion).
- Tests (about 4 minutes): types and unit tests on one machine, the browser tests over 4 (`--shard`, 2 at a time each),
  and `test` passes when all have. A PR of only `.md` files outside `docs/example/` and `tests/` skips the browser tests.
- The GitHub repo is `kiva-mccr/p2p-script-studio` (renamed from internal-script-studio; git follows the redirect,
  API calls and PRs need the new name).
- For a text-only change, run only the tests that cover it.

## Conventions worth keeping
- Minimalist above all (the user's words: "minimalist as hell"). See the guardrails in ROADMAP.md.
- Scripts and their assets never go in this repo: it is public. The one exception is the made-up example in
  docs/example/.
- The script format is docs/script-format.md, `.studio/` (history, comments, editing) is docs/studio-folder.md, and
  the folder on this computer is docs/local-folder.md: read the one you touch first. Files in `.studio/` are written once and never edited.
- Every code file gets a short note beside it (`name.md`): purpose, then "Rules and pitfalls". Read it before
  editing the file; add the rule or the bug there when you fix one.
- Every new behaviour gets a test.
- Keep screen files small: a new screen, panel or chunk of logic gets its own file rather than growing
  `Editor.svelte` or `Write.svelte`.
- No browser dialogs (confirm, alert, validation bubbles): messages and checks are shown in the page.
- A new grey line that explains how a feature works gets `class="help"`, so Hide help text (AP-43) hides it
  (`src/lib/helptext.md`).

## How the user likes to work
- One thread per feature. Each feature's mock-up is its own artifact (never a multi-board one), agreed before
  building; mock-ups for a round come first, then the features are built one at a time, each merged and checked live
  before the next starts. If the next is waiting on the user, move on to the one after.
- While checks run, do small work ahead on the next approved step (the user, 2026-12-09), unless it could get in the way
  of fixing what the checks find, usage is running low, or the step is high risk (then only read and plan).
- Use a well-kept open-source library for a piece of machinery when it removes our own code (the user, 2026-12-09);
  weigh its size and security (Tests runs `npm audit`), and say in the PR which was picked or why none fit.
- Before any new feature or system, research the libraries for it and show the user the options (the user,
  2026-12-09): free, open source and regularly released, or else an ironclad industry standard; check each one's
  licence and latest release on npm (a watermark, a "sustainable use" licence or GPL rules it out for this MIT app).
- Do not build unapproved steps; new ideas go into ROADMAP.md for the user to rank. Ask before changing a decision
  already settled (Decisions in ROADMAP.md).
- Finish a step with: tests passing, roadmap ticked, README updated in the same commit, `.claude/CHECKLIST.md` run
  through, and a short summary that says plainly what was verified and what was only simulated (unverified things go
  in docs/known-gaps.md).
- Every prompt, before finishing: tidy what was touched (dead code, stale comments, debug lines, scratch files).
- Last thing on every prompt: update this file if anything important changed (Status, commands, conventions or
  preferences; a rule learnt goes in its `.claude/rules/` file), then commit and push with the rest. Finished steps go in the roadmap, not here.
  Keep this file short to save tokens.
- Save tokens: search ROADMAP.md by step ID instead of reading it whole; read a file's note before the file.
- Model: switch a thread to the model the coordinator names, without asking (the user, 2026-12-09).
- Merging: the user lets Claude merge its own PRs once checks pass. Turn on auto-merge right after opening a PR
  (nothing wakes a thread when CI ends), then check the deploy and the live site.

## Status
- Every step through EX-30 (2026-12-08) is built and ticked in ROADMAP.md. Not built: AP-36 (shelved by the user),
  AS-6 (crop photos, later), CC-2 (update the script to match the video, a maybe), UX-5 (dropped for SB-4).
- Now: a rebuild of the core in place (the user, 2026-12-08). The plan: https://claude.ai/artifact/7fEQde7CPF25e5z8ArvkDi. News and the
  per-PR chart now live on the coordinator's roadmap (2026-12-09): after each merge send the coordinator the tally
  row and a short news item, instead of writing News in the plan. Order agreed: stage 0 (measure,
  done), 1 (one definition of the format, done), 3 (per-row results so typing is cheap, done),
  4 (draw only rows near the screen, done), 2 (the row as shown, done), 4b (CR-10, done), 7 (CR-8, done), 5 (media, done), 6 (split the Editor, done), the script session (done),
  Finish (rules into `.claude/rules/`, testable ones into `rules.test.ts`; done). The rebuild is complete.
  Next (the user, 2026-12-09): the areas it didn't reach, one by one in order of impact: AR-1 to AR-10 in ROADMAP.md,
  AR-1 (Review shares Write's row drawing) and AR-1b (comment cards drawn only near the list's view,
  lib/cardwindow.md, on the rows' own window, lib/nearwindow.md) are done; AR-1c and AR-1d came out of it, unranked.
  AR-3 (one export pipeline: lib/exported.md, one file per format) is done. AR-5 (takes in the one player,
  lib/takesound.md) is done.
  HI-4 (branching versions) is built in stages, each agreed first: HI-4a (History's timeline, read-only, lib/tree.md)
  and HI-4b (lit dots, the base, Join Lines from the newest save, lib/joining.md) are done; HI-4c (branches that hold
  their own text) is done (lib/branches.md: a working copy per branch in `.studio/branches/<id>/`, script.md stays
  the first working branch, a new branch is named first, a join lands where the base is and can close the branches
  it took from); HI-4d (mock-up agreed 2026-12-09: https://claude.ai/artifact/36YH4kmZEWW1ygocbNh7VS): done in two parts: one
  branch in review at a time and the reading side per branch (lib/history.md), then comments that stay in their
  branch and follow a joined row (lib/comealong.md). HI-4's stages are all built; left unranked: renaming a branch,
  the join animation, the miniplayer.
  AR-11 (sensors across the app, AR-11a and AR-11b; the user put it next, 2026-12-09) is done.
  Timeline playback (PB-1 to PB-4 in ROADMAP.md, the user's next priority, 2026-12-09): PB-1 to PB-4 are done (on-time cuts, no gap between rows, the one-frame
  blend, Edge's picture-in-picture and resizing), and PB-7 (collage videos move in the export, undecodable ones named);
  then PB-8 (0.5× frame blend), PB-9 (video stills kept), PB-10 (the export no longer freezes the page). Next, the
  user's pick (2026-12-09): the playing preview drawn by Pixi.js (plan first); the photo-at-size fix was set aside
  (/mnt/project-files/playback/photo-at-size.patch). PB-5 (collages slower, waiting on Kiva's sensor reading) and PB-6
  (hardware encoding in the export) are ideas to rank.
  BX-1 (the big example, a zip on a release: scripts/bigexample/build.md) and BX-2 (Settings › Big example, served beside the site by the deploy, lib/bigexample.md) are done.
  AR-12 (shared colours kept, an audit; `rules.test.ts` guards it) is done. AR-13 (speed readings on every PR,
  `npm run speed`, the `speed-readings` branch) is done.
  The user agreed all of them at once (2026-12-08, overnight): build in that order, one PR each, merged and checked live,
  News entry each; Opus, Fable for the player, file handler, script session and stage 5; style PRs held for review.
  Nothing on disk changes; nothing visible either, except near-identical styles evened out (with before/after shots).
  Track the tally after each stage (`node scripts/tally.cjs b5b5fc5 HEAD`: files, lines, functions, sensors, tokens).
- The user is running real-world checks with the field test checklist:
  https://claude.ai/artifact/FT4p8XLBVTSrEQMow71NDb. Old mock-up boards (to 97):
  https://claude.ai/artifact/2XDZmS7J5NEPZsz91RQMiL (private to the user).

## Rules learnt from earlier steps
The rules learnt from earlier steps are in `.claude/rules/`, each file loaded only when a matching file is worked on
(the rebuild's Finish step, 2026-12-09): `tests.md` (tests/), `script-format.md`, `folder.md`, `media.md` (all of
src/), `screens.md` (src/screens/), `security-build.md` (src/, public/, scripts/, .github/, package.json). A new rule
goes in the file for its area, never back here; one a look at the files can hold also gets a test
(`tests/unit/rules.test.ts`, or its own like `oneplayer.test.ts`). Two that hold everywhere:
- `noUnusedLocals` is on: an unused import or variable fails `npm run check`.
- Flaky tests show up under load: fix the race, never add retries (the command is in rules/tests.md).

## Known gaps
What was never seen for real (real Windows, devices, two computers, the shared drive) is in docs/known-gaps.md.
Add to it when a step leaves something unverified; remove a line when the user confirms it.

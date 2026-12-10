# P2P Script Studio: project notes for Claude Code

A free, minimalist web app for writing, reviewing and producing educational video scripts. Scripts are
three-column Markdown (dialogue, on screen, images and files) kept in a shared folder (a Windows mapped network
drive; OneDrive works too) that each person opens through the browser (Chrome and Edge, desktop only). It runs from
GitHub Pages at https://p2p-script-studio.kivamccr.xyz/: no server, no database, no sign-in. The GitHub repo is
`kiva-mccr/p2p-script-studio` (renamed from internal-script-studio; git follows the redirect, API calls and PRs need
the new name).

## Read only what the work needs
- `.claude/status.md`: where the work stands and what is next. Read it before starting a step.
- `.claude/working-style.md`: how the user likes work to run (mock-ups, approvals, merging). Read it when starting
  and when finishing a step.
- `.claude/rules/`: rules learnt from earlier steps, each loaded on its own when a matching file is worked on:
  `tests.md`, `script-format.md`, `folder.md`, `media.md`, `security.md` (src/), `screens.md` (src/screens/),
  `build-deploy.md` (package.json, scripts/, .github/: pins, CI, the deploy and the live site). A new rule goes in
  the file for its area, never here; one a look at the files can hold also gets a test (`tests/unit/rules.test.ts`).
- ROADMAP.md: steps, status and settled decisions; tick `[x]` as steps land and keep the IDs stable. Search it by
  step ID instead of reading it whole.
- The script format is docs/script-format.md, `.studio/` is docs/studio-folder.md, the folder on this computer is
  docs/local-folder.md: read the one you touch first. Files in `.studio/` are written once and never edited.
- Every code file has a short note beside it (`name.md`): purpose, then "Rules and pitfalls". Read it before the
  file; add the rule or the bug there when you fix one.
- What was never seen for real (Windows, devices, two computers, the shared drive) is in docs/known-gaps.md:
  add to it when a step leaves something unverified; remove a line when the user confirms it.

## Run and test
- Svelte 5 + TypeScript, built with Vite. `npm ci`, `npm run dev`.
- `npm run check` (types), `npm run knip` (dead code), `npm test` (Vitest, `tests/unit/`), `npm run e2e`
  (Playwright, `tests/e2e/`, builds and serves the app itself). For a text-only change, run only the tests that
  cover it.
- `noUnusedLocals` is on: an unused import or variable fails `npm run check`.
- Flaky tests show up under load: fix the race, never add retries (rules/tests.md).
- Every push to main that changes code deploys; merge only through a PR, which needs the `test` check (about 4
  minutes). Details in rules/build-deploy.md.

## Hard rules
- Minimalist above all (the user's words: "minimalist as hell"); see the guardrails in ROADMAP.md.
- Scripts and their assets never go in this repo: it is public. The one exception is the made-up example in
  docs/example/.
- Every new behaviour gets a test.
- Build nothing the user has not approved; new ideas go into ROADMAP.md for the user to rank. Ask before changing a
  settled decision.
- Library first: research the libraries for any new feature and show the user the options (working-style.md).
- Finish a step with `.claude/CHECKLIST.md`, tidy what was touched, update status.md (and this file only if a
  command or hard rule changed), then commit and push. Keep this file short: detail goes in the files above.

## Shared preferences
Before starting work, read Kiva's cross-project preferences at https://raw.githubusercontent.com/kiva-mccr/claude-preferences/main/PREFERENCES.md (or the kiva-mccr/claude-preferences repo if private) and follow them unless this file says otherwise.

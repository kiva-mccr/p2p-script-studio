# P2P Script Studio: project notes for Claude Code

A free, minimalist web app for writing, reviewing and producing educational video scripts. Scripts are
three-column Markdown (dialogue, on screen, images and files) kept in a shared folder (the team uses a Windows mapped
network drive; OneDrive works too) that each person opens through the browser (Chrome and Edge, desktop only). The app
runs from GitHub Pages: no server, no database, no sign-in. The roadmap (steps, status, decisions) is ROADMAP.md: tick
`[x]` there as steps land and keep the IDs stable.

## Run and test
- Svelte 5 + TypeScript, built with Vite. Install: `npm ci`. Run: `npm run dev`.
- Checks: `npm run check` (types), `npm test` (Vitest, `tests/unit/`), `npm run e2e` (Playwright, `tests/e2e/`,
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
- Do not build unapproved steps; new ideas go into ROADMAP.md for the user to rank. Ask before changing a decision
  already settled (Decisions in ROADMAP.md).
- Finish a step with: tests passing, roadmap ticked, README updated in the same commit, `.claude/CHECKLIST.md` run
  through, and a short summary that says plainly what was verified and what was only simulated (unverified things go
  in docs/known-gaps.md).
- Every prompt, before finishing: tidy what was touched (dead code, stale comments, debug lines, scratch files).
- Last thing on every prompt: update this file if anything important changed (Status, a rule learnt, commands,
  conventions or preferences), then commit and push with the rest. Finished steps go in the roadmap, not here.
  Keep this file short to save tokens.
- Save tokens: search ROADMAP.md by step ID instead of reading it whole; read a file's note before the file.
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
  then Finish (area rules into path-scoped rule files, testable rules into tests).
  The user agreed all of them at once (2026-12-08, overnight): build in that order, one PR each, merged and checked live,
  News entry each; Opus, Fable for the player, file handler, script session and stage 5; style PRs held for review.
  Nothing on disk changes; nothing visible either, except near-identical styles evened out (with before/after shots).
  Track the tally after each stage (`node scripts/tally.cjs b5b5fc5 HEAD`: files, lines, functions, sensors, tokens).
- The user is running real-world checks with the field test checklist:
  https://claude.ai/artifact/FT4p8XLBVTSrEQMow71NDb. Old mock-up boards (to 97):
  https://claude.ai/artifact/2XDZmS7J5NEPZsz91RQMiL (private to the user).

## Rules learnt from earlier steps
- Shared helpers (CU-1): write a file with `writeText`/`writeFile` and name new files and ids with `randomId`
  (lib/files.ts), keep records in `.studio/<name>` on a `shelf` (lib/records.ts; byte for byte, `studiofolder.test.ts`), name copies with `freeName` (lib/folder.ts).
  `noUnusedLocals` is on: an unused import or variable fails `npm run check`. A wait that tests shorten through
  localStorage is read with `knob(key, real)` (lib/knobs.ts, CU-2).
- The app's name and slug come from `src/appname.ts` (AP-70): never write "Script Studio", a sealed file name or an
  IndexedDB name out; use `APP_NAME`, `SEALED_FILE` (lib/sealedfile.ts) or `dbName('…')`.
- Test Chromium crashes reading a folder handle back from IndexedDB: e2e tests fake it (`tests/e2e/folder.ts`),
  with a real folder handle from the browser's private storage standing in for the picked folder.
- e2e tests run as "Sam": use other names for other people's versions and editing files. Someone else's save is a
  change file (`changeFile` / `writeChange` in `tests/e2e/folder.ts`), not a write to script.md (that's now an
  outside edit). Typing saves after 1.5 s in tests (`save-every`), 30 s for real; script.md comes after, so poll it.
- Checks look inside a script only when `.studio/news/` has a note about it (PF-15). `writeFile` in tests drops one as
  another computer's app would; `{ outside: true }` (Notepad, Explorer) doesn't, and is found only by the full look
  (2 min; `full-every` shortens it). A new writer of script files must call `announce` (lib/news.md). Others' takes
  are looked at every 30 s (PF-8): a test that writes someone else's take sets `takes-every`. Alone in a script, the
  check runs every 30 s (PF-16); tests run it every 5 s (`alone-every` in playwright.config.ts).
- A script with no touch for 2 minutes is away (PF-14, lib/away.md): no checks, no editing file. Tests that wait over
  2 minutes without moving the mouse must expect that; `away-after` shortens it.
- The Undo toast lasts 30 s in e2e tests (`undo-for` in playwright.config.ts), 5 s for real (UX-16), and any key or
  click outside it closes it: click Undo before typing or clicking elsewhere.
- The timeline's drawer starts folded (SB-4): a test that uses the timeline sets `timeline-open` to '1' first
  (timeline.spec's beforeEach), or clicks its bar (/^Timeline/).
- e2e tests start with the example's tour skipped (playwright.config.ts); a feature named in the tour keeps its
  `data-tour` mark, and its step in `lib/tour.ts` changes with it. The example opens on `samsVersion` of
  docs/example's script.md (lib/example.md).
- A file being written shows in a folder listing as "name.crswap" until it closes, and its real name is there, empty
  (or briefly gone), from the start. Tests read a folder's JSON files with `readJsonFiles` (waits for whole files)
  and count them with `expect.poll`, never `listFiles` + `readFile` + `JSON.parse`.
- Flaky tests show up under load: `npx playwright test --repeat-each=6 --workers=8 --trace off` (about 5 minutes)
  before handing over anything that touches saving, History or the folder. Fix the race, never add retries.
- The speech models come from the site (SE-5): pinned in `src/lib/models.lock.json`, fetched only by the deploy
  (`scripts/models.md`); a new model file the workers load must be pinned (`WANTED`) and stay under 100 MB.
- `npm run build` also makes the sealed file (SE-10, lib/sealed.md); a worker made other than with
  `new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })` breaks it.
- No AudioWorklet or other script made in the page (blob:/data:): the policy refuses it, silently in some cases
  (lib/listen.md).
- Actions are pinned to commit hashes (SE-2; `tests/unit/supplychain.test.ts`), and Tests runs `npm audit --omit=dev`:
  a new advisory fails every PR (fix: update, or `overrides` for a Node-only package; docs/security.md).
- A row's fields are one list (CR-1, lib/fields.md): a new field is one entry at its end (`tail`, never `base`). Make
  a row with `blankRow()`, a change file's with `rowData`/`rowFrom`; compare with `fieldText`, never field by field.
- A Files line's options are one list too (lib/fileline.md): read with `readFileRef`/`fileOption`, change with
  `setFileOption`; never a regex for a credit, an edit or ` (timeline)` anywhere else.
- A row's results are kept with the row (CR-3, lib/rowmemo.md): something worked out per row on every key goes through
  `perRow`, listing all it reads; `layoutmemo.test.ts` holds kept against fresh. Never `$state.snapshot` the script on a key.
- Sensors (CR-7, lib/sense.md): a new whole-script function or action gets `sensed`/`sense` around it (never inside a
  loop over rows); readings hold names and numbers only. In the console: `sensors.on()`, `sensors.summary()`, `sensors.csv()`.
- `tests/fixtures/every-feature.md` uses every feature of the format; `everyfeature.test.ts` holds today's reading of it
  to the golden .json made before the rebuild, with a message naming what broke. A new format feature goes in it
  (`UPDATE_GOLDEN=1 npx vitest run everyfeature`, then read the .json's diff).
  `variants.test.ts` does the same for 20,000 full scripts made from it (every tenth in `npm test`, all in CI or with
  `VARIANTS=all`, about a minute); a failure writes the script and today's reading to test-results/variant-<n>/.
- Citations (AP-8, lib/cite.md): a tag `[@key]` in a field is left out of anything read aloud, counted, timed or
  exported. A new place that shows, reads aloud, counts, times or exports a row goes through `shown(row)` (CR-2,
  lib/shown.md; `plain`/`marked` for other text, `toHtml` for the page), never the raw field; shown.test.ts holds it.
- Feedback's Cover is an allow-list (AP-65, lib/feedback.md): text showing the script's words, a comment, a file's name
  or a person's name goes in `data-hide`, else it shows in the picture; `cover.spec.ts` sweeps every screen. A new
  screen or panel gets a step there.
- Script files are untrusted (SE-3): script text reaches HTML only through `toHtml` (or another escaper); links only
  http(s); a folder file opens through `openFile` (lib/openfile.md), never a blob: tab of its own type.
  `untrusted.spec.ts` / `untrusted.test.ts` hold the attacks: a new place script text is shown gets a line there.
- The folder on this computer (LF-1, docs/local-folder.md, lib/localfolder.svelte.md) is optional: nothing may wait on
  it or fail without it. A new setting kept with `keep` goes in `SETTINGS` (lib/localsettings.ts) unless it names a
  script or belongs to one browser. e2e specs start with its offer skipped (`local-folder` in playwright.config.ts).
  Big files of the open script are read from copies there (LF-1c, lib/localcopies.svelte.md), through `lib/read.ts`'s
  hook: a file read any other way gets no copy, and the hook must hand back the team's name, size and date.
- Settings is five sections, each its own file (AP-76, screens/Settings.md): a new setting goes in its section's
  file under an `<h4>`; a new section is the user's call.
- For IT (SE-8) is made from `lib/forit.ts`: a new IndexedDB database, a script-naming storage key or a new address goes
  there, and `UPDATE_DOCS=1 npx vitest run forit` rewrites docs/for-it.md (the test fails until it matches).
- The wiki's calculators run only in public/sandbox.html (AP-69, lib/sandbox.md), framed `sandbox="allow-scripts"`;
  its headers come from a second Cloudflare rule (`SANDBOX_HEADERS`). Never `allow-same-origin` on that frame.
- A video's edit (AS-5, lib/clipedit.md) is on its Files line: a new place that plays, times or exports a row's video
  asks `editIn(row.files, path)` (lengths: `editedClip`), never the file as it is.
- Since SB-25 a click on a timeline block (or a line) leaves the player paused there, so `player.started` is true
  most of the time: test `player.on` for "sound is playing". There is no Stop button; Esc pauses.
- A new place that shows a folder picture as a thumbnail passes `thumbKey(folder, path)` to `makePreview` (PF-21,
  lib/thumbs.md), never the file itself as an `<img>`: that reads the whole photo every time.
- In a script over 80 rows, rows far from the screen are empty boxes that guess their height (CR-10, lib/rowwindow.md):
  code that needs a far row's fields calls `await draw(id)` first; a jump goes through `reveal` (lib/reveal.ts), never
  a bare `scrollIntoView`; a place is kept by row (lib/tabplace.ts).
- A screen that plays a video or a sound from a file uses `MediaPlayer` (CR-8, screens/MediaPlayer.md), never its own
  `<video>` or `<audio>`; lengths and speeds through lib/media.ts. `oneplayer.test.ts` holds it.
- A box over the dimmed page is a `<Window>` (CR-8, screens/Window.md): never its own backdrop, ×, or Esc handling;
  `onewindow.test.ts` holds it.
- Small helpers are written once (CR-8 part 4): lengths with `clock` and subtitle times with `stamp` (lib/time.ts), HTML
  escaping with `escapeHtml` (lib/escape.ts; never the browser's old `escape()`), a menu's click-outside with
  `{@attach outside(...)}` (lib/outside.ts).
- A file is read from a folder through lib/read.ts (CR-8 part 5): `readFile(dir, name)`, `readText`, or `fileOf(handle)`
  for a handle in hand; never `.getFile()` elsewhere (`read.test.ts` holds it). It keeps nothing, on purpose (lib/read.md).
- There is one Undo (`undo`, lib/undo.svelte.ts): offer through it, show it with `UndoMessage`, and a screen that offers
  calls `$effect(() => undo.listen())`. A toast for a script change takes back its Ctrl+Z step; never keep a copy.
- Media on demand (CR-5): videos are copied into memory only when the Timeline `want`s them (lib/videokeep.svelte.md);
  background work nobody waits for asks `await quiet(stop)` first (lib/quiet.md).
- The Editor shows the script (CR-6): a job that reads, counts or keeps something for it is a class in its own file
  (`lib/playing.svelte.ts`, `notes.svelte.ts`, `tabnew.svelte.ts`), given the screen's values as getters, never one function.
- An open script's background looks run on the session's one clock (lib/session.svelte.md): a new one goes in its
  `check` or its `EVERY` table, never a `setInterval` in a screen (`session.test.ts` holds the Editor to none).
- Every box that scrolls gets `{@attach glide}` (UX-17, lib/glide.md); `glide.spec.ts` sweeps the tabs for a browser bar.
- The built page has a Content Security Policy (SE-1, lib/csp.md). e2e specs import `test` from `./base`, which fails
  a test on any policy refusal; a feature that needs a new source adds the narrowest one in `lib/csp.ts`, with why.

## Known gaps
What was never seen for real (real Windows, devices, two computers, the shared drive) is in docs/known-gaps.md.
Add to it when a step leaves something unverified; remove a line when the user confirms it.

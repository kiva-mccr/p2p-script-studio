---
paths:
  - "tests/**"
  - "playwright.config.ts"
---
# Tests

Rules for writing and running the tests. Rules for the code itself are in the other files here. Learnt from earlier steps: add a rule here when a step teaches one, and a test for it when a
look at the files can hold it (`tests/unit/rules.test.ts`).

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
  `data-tour` mark, and its card is declared in the same file (`tourStep`, lib/tour.md; tests read the cards with `tests/toursteps.ts`). The example opens on `samsVersion` of
  docs/example's script.md (lib/example.md).
- A file being written shows in a folder listing as "name.crswap" until it closes, and its real name is there, empty
  (or briefly gone), from the start. Tests read a folder's JSON files with `readJsonFiles` (waits for whole files)
  and count them with `expect.poll`, never `listFiles` + `readFile` + `JSON.parse`.
- Flaky tests show up under load: `npx playwright test --repeat-each=6 --workers=8 --trace off` (about 5 minutes)
  before handing over anything that touches saving, History or the folder. Fix the race, never add retries.
- Since SB-25 a click on a timeline block (or a line) leaves the player paused there, so `player.started` is true
  most of the time: test `player.on` for "sound is playing". There is no Stop button; Esc pauses.
- Write's boxes and Review's cells share their labels ("Dialogue, row 1"): after a click on Review, wait for
  Review's own (`p.cell[aria-label=…]`, or the tab's `aria-current`), or the test goes on while Write still shows
  (AR-1: a test read Write's marks as Review's, one run in five under load).
- Where a sound or video was, read the element's own `played` ranges (kept before `pause()` or `load()` empties
  them), never a timer polling `currentTime`: a busy page skips the start (takesound.spec failed 7 runs in 20). An end
  found by the app's own 10 ms look can be 0.4 s late under load.
- A race on a video's frame (drawn before the sought frame came) is tested with `slowFrames` (tests/e2e/folder.ts):
  off-page videos get each frame 300 ms after `seeked`, and a blank drawn is counted (PB-7).
- After a click on a tab (Write, Review, History, Assets), wait for its `aria-current` in the Mode bar before the next
  click, or the next tab can come before this one was ever drawn (sensors.spec: no "tab: History" reading).
- e2e tests never reach the files site (BX-9, lib/filesite.md): `tests/e2e/base.ts` answers it with 404 for every
  test, as the test build's own server did before; a test that needs its files routes them itself. Without that,
  CI downloaded the real speech models and Follow my voice's "couldn't be downloaded" tests failed (2026-12-10).
- A test that measures the Editor's page (a scroll place, a height) waits for `main`'s `aria-busy="false"` first:
  until the takes are read each row has a "Reading the take…" line, and the page moves when they go (editor.spec's
  UX-3 test failed 15 runs in 20 slowed 6×, 2026-12-11).
- A wheel scrolls a box before the page hears the wheel event, and a timer (the player's 10 ms tick) can run in
  between: code that tells a hand scroll from its own by the wheel must not undo a scroll it didn't make at once
  (lib/timelinescroll.svelte.md, `SETTLE`). Test it with `el.scrollLeft = …`, a short wait, then a dispatched `WheelEvent`.

- A press is a down and an up: if the button moves between them (a list growing open, a card sliding away), the up
  lands elsewhere and there is no click, though Playwright found the button still (KP-71: Reopen, 1 run in 60).
  Before pressing in a list that is still moving, wait for its animations: `el.getAnimations({ subtree: true })`,
  each `finished` with a `catch` (a cancelled one rejects). To catch such a race, slow the drive at random in an
  init script and log the presses' targets.
- No fixed wait for something the page can say is done (AR-9): `readsDone` (opening, the list, a copy's read),
  `checkRounds` (a whole round of the 5 s check ran, in place of "a 5 s check"), `still` (after a scroll, before a
  place is measured), `studio.settled()` (takes and comments read), `keptCount` (IndexedDB). A `waitForTimeout` left
  is a window where time itself is tested, and says so on its line (`rules.test.ts`). New tests open a script with
  the `studio` fixture (`studio.open(files)`, `studio.openExample(more)`) rather than a helper of their own.
- Playback is guarded by playguard.spec (RL-2): the picture sensors' readings on a short script of every type of
  shot, held to ceilings about twice the worst of five CI runs (CI's log prints `playguard {…}` each run). A playback
  fix adds its case there, and is shown to fail with the fix undone; the clips are 720p with noise, because tiny
  clips seek and decode too fast for a fault to show. Set a ceiling from many CI runs, not five: Play's start swung
  from 0 to 795 ms over 120 runs, and ceilings from six lucky runs failed one run in thirty (2026-12-18).
- `checkRounds` counts lists of folders named `news`: a test's own `listFiles` of `.studio/news` counts as a round.
- MathLive's field takes the focus a moment (about 70 ms) after the press on it: after `math-field.click()`, wait for
  `toBeFocused()` before sending keys, or they go to the text box (equations.spec.ts failed about half its runs, 2026-12-11).
- A click at a place inside something that has just appeared goes through its locator (`locator.click({ position })`,
  after a `trial` click if the box is measured), never `page.mouse.click` at a box measured a moment before: the
  locator waits until it holds still and is what is under the pointer (feedback.spec's ring was lost twice on CI;
  shared.spec's skim the same way with `hover({ position })`). A trial hover or click still moves the pointer there.
  Before a key a box should hear, `toBeFocused()` it (shortcuts.spec's Alt+J went nowhere twice).
- A tour's keys work only once its card shows: after Meet the helpers or Take the tour, wait for the card's
  "· 1 of" before pressing → (meet.spec's Turn this helper off lost its → in 7 of 24 runs, 2026-12-23).
- Routing the site's files to 404 also fails the lazy chunks still on their way (PixiJS's `browserAll`, `init`), and
  each failure rightly asks for a new version: a test that counts those checks 404s only the entry
  (`/assets/index-`), not every file (newversion.spec, 2 in 16 under load, KP-26).
- The test floor (LK-3): Tests runs `npm run floor` (the unit tests with coverage). Twelve core `lib` files and
  `lib` as a whole have a floor in vite.config.ts (`coverage.thresholds`, lines): new code in one of them needs a
  unit test, or the check fails naming the file. Raise a floor when a file's share rises; never lower one to pass.
  Counting lines slows the heavy unit tests two to three times in CI, so a unit test may take 20 s (`testTimeout`),
  not Vitest's 5: keep a test's own work small all the same.
- A picture of the whole page (`toHaveScreenshot`) first puts the page at its top and waits for `still`: where the
  page rests under the timeline differed by a few pixels one run in 30 (lockedlooks.spec, LK-4). No real video in a
  locked picture: use flat-coloured pictures (`bmp`).
- `toHaveCount(0)` on what a screen is still to draw passes at once, before the screen is there: wait for the screen
  first (screens.spec's storyboard: its frames, then no file's name left in place of a picture; a live check of BD-1
  took its picture with every frame still a name, 2026-12-17).
- A box measured in the same instant something inside it loads (a picture) is where its smaller self fitted: the app
  places it again from a ResizeObserver, before the frame is drawn. Wait for the picture's `complete` and two
  animation frames before `boundingBox()` (feedback.spec, KP-57: 546 px in a 520 px window, once in CI).
- Counting pictures (blob URLs) a closed screen leaves: start once Write's own are made (`main` not busy, then none
  made for a second, counted from the first one made, not from the page's start), hold file reads back so the screen
  closes mid-loop, and close it by picking another format, not Back to the script (print.spec KP-69, storyboard.spec
  KP-65: Write's late video URL was counted 1 run in 40).

## Docs to read first (for Claude)
- Playwright (the app pins @playwright/test 1.63.0): https://playwright.dev/docs/intro and
  https://playwright.dev/docs/api/class-page (playwright.dev is in the cloud's allowed hosts).
- cover.spec counts a word of the example as the app's own once it appears anywhere in src/ (comments too): an example in a code comment taken from the example script ("everyday") made Cover's hidden "“everyday”" look like the app's words (WL-1). Use made-up words in comments.
- `locator.screenshot()` rounds the box out: an element at a fractional top comes out a pixel taller (32 or 33 as a
  scroll lands). To compare it with a crop of another picture, take `page.screenshot({ clip: await el.boundingBox() })`
  instead (feedback.spec's drawer outline test read 7 to 29 against about 2, 2026-12-18).
- A new entry in docs/features.md needs its place in the big example in the same pull request
  (`scripts/bigexample/features.ts`; `tests/unit/bigexample-features.test.ts` fails without one, BX-18d).

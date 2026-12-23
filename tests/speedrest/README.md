# tests/speedrest: the rest, measured once (AR-10)

`npm run speed:rest` walks the screens the speed session (tests/speed) doesn't reach, with the sensors on from the
first line, once at full speed and once with the processor slowed 4×: the script list (31 scripts, its For me
switch, the Wiki, People and Files windows), the wiki in Write's side panel on the 240-row script (search, a page
with its calculator, a [[link]], a page with a picture, a source, wide and narrow), the Planning panel (edit, tick,
close), Find (a common word typed a letter at a time, Enter through its matches, a rare word, Replace all), Feedback
(a row on screen in the middle of the script, its pictures, the note, then the page beside the script) and the tour in the example (every tab's steps).
Each area's readings (name, ms, what was done, the conditions) go to `speed-rest/<area>/<rate>x-1.json`;
`node --experimental-strip-types scripts/speed.ts sum speed-rest/<area>` sums one up. About 2 minutes here.

`clip.spec.ts` (AR-4) measures the Edit clip window on the big example's 4K clip and a reversed clip: opening it
(the file's length read, the filmstrip filled), dragging the cut's end, and 4 s of playing in place, with the freezes of
each part apart. It needs the big example unzipped: `BX_DIR="<…>/Water Cycle" npx playwright test -c
playwright.speedrest.config.ts clip.spec` (about a minute); the numbers print and go to `speed-rest/clip-<case>/`.

`assets.spec.ts` (AS-14) times the asset browser on a big set: the big example plus 11 copies of its episode (13
scripts, 288 pictures and videos, about 1.6 GB, written into a browser profile on disk: a test's own context is
allowed too little storage). Reuse a file from a row and the list's Files window, each opened twice (nothing kept,
then the small copies kept): until it shows, every script is listed, the pictures in view; scrolled to the bottom and
every picture made; a skim across a 4K and an HD video; Find a letter at a time. Then the Assets tab. `BX_DIR="<…>/Water
Cycle" npx playwright test -c playwright.speedrest.config.ts assets.spec --trace off` (about 7 minutes; `COPIES=n`
for another size, `PROFILE=1` for a CPU profile of each scroll); numbers to `speed-rest/assets-<case>/`.

Not on a PR and not in `npm run e2e` (its own config, `playwright.speedrest.config.ts`): it was a one-off reading
(the user, 2026-12-10), kept so a fix to one of the AR-10x steps can be measured the same way again.

## Rules and pitfalls
- A measuring test must not slow what it measures: looking for the window by its role on every poll (Playwright
  searching Write's thousands of elements) was most of the freezes slowed 4× in AS-14's first run. Take one handle
  on the window and look through it, at most every 100 ms.
- `readFile`'s bytes are the size of the file opened, not what was read: a kept copy opens the file only for its
  size and date.
- The tour needs the example and `tour-taken` set (as after Take the tour); every other area uses the e2e set-up.
- A freeze with nothing in its `sensed` and `blocking` near 0 is the browser laying out or drawing, not our code.

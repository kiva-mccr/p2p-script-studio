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

Not on a PR and not in `npm run e2e` (its own config, `playwright.speedrest.config.ts`): it was a one-off reading
(the user, 2026-12-10), kept so a fix to one of the AR-10x steps can be measured the same way again.

## Rules and pitfalls
- The tour needs the example and its own `tour-skipped` taken away; every other area uses the e2e set-up.
- A freeze with nothing in its `sensed` and `blocking` near 0 is the browser laying out or drawing, not our code.

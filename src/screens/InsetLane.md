# `src/screens/InsetLane.svelte`

The inset track (AS-22, Kiva 2026-12-14, mock-up "Inset track of clips", option A): a lane under the voice-over in the
open drawer, with a bar for each inset clip from where it starts for as long as it shows, and Add (a picture or
clip placed where the playhead is: Choose a file… or Reuse a file…, `AddMenu` small; Kiva 2026-12-14 asked for
Reuse a file). Click a bar to pick it (its panel is `InsetPanel.svelte`), drag it to move it,
drag its right end to trim it; on a picked bar ← → move it a tenth of a second, Shift+← → trim it, Delete takes it off.

AS-26 (Kiva, 2026-12-16, direction B "a line for each place, always open"): one line for each place in use
(`insetLines`, lib/insetlines.ts), top first in `placeOrder`, so clips that show together never cover each other. Each
line's sticky label has a tiny frame (plain elements, a block placed by `insetBox`) and the place in words; the first
also holds "Inset" and Add. With no inset clips there is one empty line. A clip carried up or down onto another line
takes that line's place when let go (`onPlace`, or `onMove` with the place when it moved in time too); the line under
the pointer is tinted (`data-aim`) while carrying.

- Its right-click menu (lib/acts.md) has Remove, the same call as Delete.
- **Used by:** `screens/TimelineTracks.svelte`, which does every change (lib/timeline.ts `placeInset`, `changeInset`,
  `dropInset`). **Tests:** `tests/e2e/inset.spec.ts`; the helpers in `tests/unit/inset.test.ts`, `insetlines.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- Snapping (Kiva's pick A, 2026-12-14): a moved clip's start or end, or a trimmed end, lands on one of `snaps` (row starts, run-on ends, the script's end, the playhead: the tracks') or another inset's start or end within 8 px (`snapTo`, lib/timeline.ts); Alt held drags freely. `land` is where it would land, used for drawing and letting go alike, and its blue line (`data-snapped`) shows what it snapped to. Arrow keys never snap.

- A bar's key is `<row id>/<n>` (its row and its place in the row's line): moving it to another row gives it a new
  key, which the tracks pick again (it goes last in its new row).
- The lane is shown in Review only when the script has inset clips, and there it only shows them.
- A drag under 4 px is a click (pick or unpick); the move or trim is written once, on letting go (a trim not snapped to a point is rounded to a tenth).
- A move is never snapped here: `placeInset` rounds it to a tenth from its row's start (snapping both ways could land back where it was). The tracks keep it before the script's end: a clip starting past it would show for no time and leave no bar.
- AS-26: the lines' tops and bottoms are read when a move starts (in `press`, the pointer's handler), never while the
  lane is drawn; `lineUnder` finds the line from them. Let go off every line, a clip keeps its place.
- AS-26: carried only up or down (under 4 px along) its time stays as it was (`land` is its own start, no snapping);
  4 px either way is a drag, not a click. A trim (its end) never changes the line.
- AS-26: the carried bar is moved by `transform` and lifted (`z-index: 2`) over the other lines; the lines must not
  clip (`overflow`) or it vanishes between them.
- AS-26: the label stands on the ground colour, so the start of a clip under it is hidden (clicks go through,
  `pointer-events: none`); the bar's own name shows once it is past the label.

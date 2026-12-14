# `src/screens/InsetLane.svelte`

The inset track (AS-22, Kiva 2026-12-14, mock-up "Inset track of clips", option A): a lane under the voice-over in the
open drawer, with a bar for each inset clip from where it starts for as long as it shows, and Add (a picture or
clip placed where the playhead is: Choose a file… or Reuse a file…, `AddMenu` small; Kiva 2026-12-14 asked for
Reuse a file). Click a bar to pick it (its panel is `InsetPanel.svelte`), drag it to move it,
drag its right end to trim it; on a picked bar ← → move it a tenth of a second, Shift+← → trim it, Delete takes it off.

- Its right-click menu (lib/acts.md) has Remove, the same call as Delete.
- **Used by:** `screens/TimelineTracks.svelte`, which does every change (lib/timeline.ts `placeInset`, `changeInset`,
  `dropInset`). **Tests:** `tests/e2e/inset.spec.ts`; the helpers in `tests/unit/inset.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- A bar's key is `<row id>/<n>` (its row and its place in the row's line): moving it to another row gives it a new
  key, which the tracks pick again (it goes last in its new row).
- The lane is shown in Review only when the script has inset clips, and there it only shows them.
- A drag under 4 px is a click (pick or unpick); the move or trim is written once, on letting go, snapped to a tenth.
- A move is never snapped here: `placeInset` rounds it to a tenth from its row's start (snapping both ways could land back where it was). The tracks keep it before the script's end: a clip starting past it would show for no time and leave no bar.

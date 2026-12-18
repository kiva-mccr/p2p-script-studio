# `src/screens/ClipTiming.svelte`

A clip on top's timing as one list (SW-2, Kiva's go 2026-12-18 15:05Z, mock-up
https://claude.ai/artifact/FPe3m7qF8nQ27iANwCNP7L), under InsetPanel's Where and Size. **Its start**: With its row,
After the clip running on (only while a clip runs on under its row), a delay, or Stitch to…. **Its end**: the
ready-mades by today's names (Its own length, Stop at the row's end, Fit its turn, Exactly…; lib/readymade.ts) and
Stitch to… (SW-1). Under the end line, the picked way's own line: its speed (0.5 1 1.5 2, the rest in a list) for Its
own length and Stop, the seconds for Exactly…, where Fit its turn ends (and the run-on choice for it, when it reaches past its row or stops), or for a
stitched video Keeps its speed | Fits and the speed it plays at (blue slower, amber faster, red outside half to double).

- **Used by:** `screens/InsetPanel.svelte`.
  **Tests:** `tests/e2e/cliptiming.spec.ts`, `tests/e2e/stitch.spec.ts`, `tests/e2e/inset.spec.ts`,
  `tests/unit/readymade.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- It keeps nothing: a ready-made, a speed or a length goes out through `onEnd` (TimelineTracks' `endInset` writes the
  Files line and the Timeline part in one change, one Undo step); stitches through `onLetGo` / `onFits` / `onGap`.
- A stitched end lights Stitch to… (it reads "On “word”") with its gap, Let go and red notes (found nothing, a loop,
  an end before its start, carried past the script's end). Picking a ready-made lets the end stitch go.
- A stitched start hides the delay; With its row / After the clip running on then let it go (it stays where it is).
- With nothing running on under its row, With its row is lit whatever `over run-on` says: both play the same then,
  and the old default stays unwritten, so a clip that later has a run-on above it waits for it as before.
- The speed shown is as it plays (a fitted stitch's pace included, `clip.held.pace`).
- The length of a fitted turn is worked out in `insetsOf` (lib/timeline.ts, `turnEnd`), never here.
- Fit its turn shows from the clip (`turnEnd`), not the Files line: the edit is per file, so a trimmed use (its own
  `for`) or a second use of the same file shows Exactly…. Fresh-eyes review on PR 818 found trims undone by the fit.
- What a stitch says is `data-hide` (the script's words and file names).

# `src/screens/ClipTiming.svelte`

A clip on top's timing (clip unification step 4, Kiva's pick 2026-12-16 15:49Z): Speed (its own length at a speed,
from a list), Length (exactly the seconds typed: `for`, a video fitted to it with `fit row`) or Fit its turn (`fit turn`
on its Files line: filling the gap until the next clip in its place starts, across rows while it runs on, at most to its
row's end when it stops or when no clip follows (fresh-eyes review: a slot to the script's end slowed it to 0.05×); Kiva 18:42Z, "choose ... based on other video editor behavior": fit to fill), with a short
note of what it does (`turnBy`: where it ends, its row, the next clip or the script's end).

- **Used by:** `screens/InsetPanel.svelte` (its Timing column).
  **Tests:** `tests/e2e/cliptiming.spec.ts`, `tests/unit/cliptiming.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- SW-1b: `held` (its end is stitched) disables the three ways and says so; the speed shown is as it plays, the
  stitch's pace included (`clip.held.pace`).
- It keeps nothing: `onTiming` goes to TimelineTracks' `timeInset`, which writes the Files line and the Timeline part
  in one change (one Undo step).
- A picture has no speed: Speed is off for it, and its Length is its `for`.
- The length of a fitted turn is worked out in `insetsOf` (lib/timeline.ts, `turnEnd`), so the preview, the MP4 and
  Resolve / Premiere all agree; never here.
- Fit its turn shows from the clip (`turnEnd`), not the Files line: the edit is per file, so a trimmed use (its own
  `for`) or a second use of the same file shows Length. Fresh-eyes review on PR 818 found trims undone by the fit.

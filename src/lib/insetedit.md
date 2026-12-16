# `src/lib/insetedit.ts`

Clips on top changed in their rows (AS-22, AS-29): `changeInset`, `placeInset` (moved or added at a time, to the row
under it, its Files line with it), `dropInset`, `withInsetEdit`. Split out of lib/timeline.ts in step 6 (AS-30e) for
its size.

- **Used by:** `screens/TimelineTracks.svelte`. **Tests:** `tests/unit/inset.test.ts`.

## Rules and pitfalls

- Each change is a row's Files and Timeline line together, and the line is written with those new Files (the place
  words list a row's pictures from its Files: a line written with the old ones named a clip that had gone).

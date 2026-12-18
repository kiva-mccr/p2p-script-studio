# `src/lib/splatsmall.svelte.ts`

`SplatSmalls`: the timeline's small picture of each Gaussian splat (GS-1), its view on the first row that uses it,
drawn by `splatStill` (lib/splat.ts) from the file's URL that lib/timelinepics.ts reads, and drawn again when that
view changes. Timeline hands them to the blocks beside the photos' small copies.

- **Used by:** `screens/Timeline.svelte`. **Tests:** `tests/e2e/splat.spec.ts` (the block's picture).

## Rules and pitfalls

- Made while the screen is made (it has `$effect`s). Its pictures are freed when the screen goes and when a splat
  leaves the script; a picture of an old view is freed when the new one comes (no blink in between).
- One picture a file, from the first row using it: a splat used on two rows with two views shows the first's on
  both blocks (the playing preview shows each row's own).

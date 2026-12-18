# `src/lib/findloop.ts`

Find a loop (AS-21, Kiva's picks 2026-12-18, mock-up https://claude.ai/artifact/P8vgf3eKoiop4ciR5rKFrz): in and out
points in a video where the frame that would follow the out point matches the in point's, so its cut can repeat
(`repeats` in the edit, lib/clipedit.md) without a jump. Library: pixelmatch (ISC, Mapbox) counts the pixels that
differ; ssim.js was 9× bigger and slower over thousands of pairs, resemblejs unreleased since 2023.

- **Used by:** `screens/EditClip.svelte` (the Find a loop button, loaded with `await import` when pressed).
  **Tests:** `tests/unit/findloop.test.ts`, `tests/e2e/clipedit.spec.ts`.

## Rules and pitfalls

- Frames come small from `stillsAt` (lib/frames.md, its worker), never by seeking a `<video>`: 48 × 27 is enough to see
  a jump and keeps 300 frames' pairs (about 45,000) near a second. A file WebCodecs can't read gives null: no loop.
- Two passes: the whole video at most 300 frames (15 a second at most), then frame by frame (1/30 s) one step either
  side of each find, half a second at most (`NEAR`; fresh-eyes review: the window grew with the video, an hour's
  froze the page). A long video takes about as long as a 30 s one; its finds are only as fine as its first pass.
- A join's neighbour past either end of the video counts as the join itself, never as a perfect match.
- A join's score is the out frame against the in frame plus half each of the frames either side (the motion carries
  on), plus a tenth of the average colour drift, so of two joins pixelmatch counts as clean the steadier light wins.
- At least 1 s long; three at most, none starting within a second of a better one at much the same length.
- The pairs are scored in rounds of 4000 with a pause between, so the page keeps answering while it works.
- It never changes the file, nor the cut by itself: the marks are offers, a click sets the cut.

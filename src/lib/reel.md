# `src/lib/reel.ts`

The video's clips read from the folder and stepped through frame by frame (SB-3; out of lib/video.ts for EX-36):
`ready` reads a clip's media (a picture with its turn and crop, a collage, a card, a video played frame by frame by
`playVideo`, a splat by `playSplat`), `Reel` steps through the picture track and the clips on top, giving each frame's
parts for lib/video.ts to paint. Shared by the file (`makeVideo`) and the preview's Play (`playLive`). Also `itemAt`
and `between` (re-exported by lib/video.ts).

- **Used by:** `lib/video.ts`. **Tests:** `tests/unit/video.test.ts` (`between`, `itemAt`), `tests/e2e/video.spec.ts`.

## Rules and pitfalls

- `Reel.step` moves on one frame: a clip is read at its cut and the last let go. Play steps through the frames it is
  late for without painting them, so videos stay on time and a heavy shot skips rather than slows.
- Only the first step may start a clip part way in (Play from a block, `partWay`): what has played goes into `into`,
  each collage place's too. Every later clip starts at its start, as in the file.
- After `close`, a clip still being read is let go as soon as it arrives (Play's Stop during a cut).
- `playVideo` lets its mediabunny input go when any read before playing fails, not only when the track can't be
  decoded (CR-12's review).
- DR-3b: a see-through video (a WebM with alpha) is read with its see-through kept (`CanvasSink` `alpha`, the mixing
  canvas cleared before each frame) and marked `clear`, playing or as a still, so lib/video.ts draws a clip on top
  with no box and no edge. Tests: `tests/e2e/seethrough.spec.ts`.

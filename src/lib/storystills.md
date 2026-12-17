# `src/lib/storystills.ts`

The storyboard's pictures (BD-1): `storyStill` gives a frame's picture as a blob URL, at most 480 px.

- **Used by:** `screens/Storyboard.svelte`. **Tests:** `tests/e2e/storyboard.spec.ts`.

## Rules and pitfalls

- A video's frame is decoded by Mediabunny (`framesAt`, lib/frames.md) at the moment the frame starts, through the
  edit's cut, speed and direction (`sourceTime`), cropped as edited (`picturePart`); a last frame (a hold after a
  video) is asked for with `at` = Infinity. Without WebCodecs it falls back to the video's kept still (its first frame).
- A picture, TIFF or PDF goes through `makePreview` with `thumbKey`, so its small copy is kept in this browser
  (rules/media.md); a turn or crop (AS-6) is drawn from that copy.
- The caller revokes the URLs.

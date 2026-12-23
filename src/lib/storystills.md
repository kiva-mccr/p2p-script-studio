# `src/lib/storystills.ts`

The storyboard's pictures (BD-1): `storyStill` gives a frame's picture as a blob URL, at most 480 px.

- **Used by:** `screens/Storyboard.svelte`, `screens/Print.svelte`. **Tests:** `tests/e2e/storyboard.spec.ts`, `tests/e2e/print.spec.ts`.

## Rules and pitfalls

- A video's frame is decoded by Mediabunny (`framesAt`, lib/frames.md) at the moment the frame starts, through the
  edit's cut, speed and direction (`sourceTime`), cropped as edited (`picturePart`); a last frame (a hold after a
  video) is asked for with `at` = Infinity. Without WebCodecs it falls back to the video's kept still (its first frame).
- A picture, TIFF or PDF goes through `makePreview` with `thumbKey`, so its small copy is kept in this browser
  (rules/media.md). A turn or crop (AS-6) is cut from the file itself (`createImageBitmap`), never from that copy:
  a tight crop of the 640 px copy was blurry in the frames (KP-91, the old maps example). Only a file the browser
  can't open (TIFF, PDF, HEIC) is cut from its copy.
- `onLength` hears a video's edited length (Print's play mark, EX-31), from the decode or the kept still's length.
- Each frame is made once and shared (`madeOnce`, lib/madepics.md), keyed by file, stamp, moment and edit; the callers
  never revoke the URLs. A frame that is the file's preview itself (`own: false`) is freed only by the preview's entry,
  so it is asked for again (`previewUrl`) each time, never handed out from the kept frame: once the preview's entry was
  let go (500 pictures, the "Every script" search and Reuse a file count too), the kept address was dead and the frame
  showed blank until the script was opened again (KP-96). A frame with no picture is not kept (KP-97).
- A splat (GS-1) is drawn from its row's view by `splatStill` (lib/splat.ts), 16:9: never its file as a picture.

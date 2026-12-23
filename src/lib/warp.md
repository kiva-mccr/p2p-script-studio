# `src/lib/warp.ts`

A video frame's crop drawn on a canvas for the exports (AS-5): `cropped` scales a rectangle's part, or straightens a
flattened crop pixel by pixel (`flatten`, bilinear, on raw RGBA), at most the export's frame in size.

`picturePart` (AS-6) draws a picture's turn and crop at most a size, for the timeline's preview (lib/raster.ts).

- **Used by:** `lib/raster.ts` (`picturePart`), `lib/video.ts` (each frame of the video export), `lib/editmedia.ts` (`picture`: first and last frames).
  **Tests:** `tests/unit/clipedit.test.ts` (`flatten`), `tests/e2e/clipedit.spec.ts` (the video export).

## Rules and pitfalls

- Done on the CPU, not WebGL (test Chromium's WebGL isn't sure, and the export isn't real time); the frame is read
  back at most twice the output's size so a 4K frame isn't read whole for every frame.
- `into` reuses one canvas for a video's frames; `paint` draws it at once, before the next frame overwrites it.
- DR-3b: `cropped` clears the canvas it is given before a straight crop: a see-through frame drawn over the last
  one left the last one showing.

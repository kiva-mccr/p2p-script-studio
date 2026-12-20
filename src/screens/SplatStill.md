# `src/screens/SplatStill.svelte`

A Gaussian splat as a picture of one view (GS-1), with a "3D" tag: the tile in a row's Images and files
(`Preview.svelte`, 213 × 120, as an edited video's). Drawn at twice its size by `splatStill` (lib/splat.ts).

- **Used by:** `screens/Preview.svelte`. **Tests:** `tests/e2e/splat.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- `data-splat` says `drawing` or `drawn`: tests wait for `drawn` before reading its colours.
- Until its first picture the tag says "Reading the splat…" (KP-89: a big capture took a while, black); a file that
  can't be drawn goes back to its tag, and the tile's owner shows its chip.
- Drawn again when the URL, the view or the size changes; the old picture is freed when the new one is there.
- A file that can't be drawn calls `onFail` (FilesCell then shows its chip with kind and size).
- `fill` (a clip on top in the preview, LookBig): its box's size, no tag. `onDrawn` once drawn or failed.
- Its picture is asked for with an abort signal: one scrolled past before its turn on the still stage is never drawn,
  so many tiles going by don't hold up the ones on show (fresh-eyes review).
- `tag`: the tile's words, "3D", or "3D · moves" for a splat with a camera move (GS-2, from Preview).

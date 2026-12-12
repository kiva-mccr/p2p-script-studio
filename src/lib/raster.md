# `src/lib/raster.ts`

A photo's file as something to draw, decoded off the page at the size it is shown (`raster`, `rasterFor`); an SVG is
drawn on a canvas at that size. Split out of `lib/shotstage.ts` (AR-10l) so it carries no Pixi.

- **Used by:** `screens/PreviewShot.svelte` (starts a shot's photos at once), `lib/shotstage.ts` (`photo`, and
  `sharper` when a box grows). **Tests:** `tests/e2e/timeline.spec.ts` (a photo at the size shown, decoded while
  Pixi is still coming).

## Rules and pitfalls

- Never the whole photo for a small box: it is scaled down for its box in screen pixels, rounded up to 128 px
  (`STEP`), with the best filter, and never up (`whole` says it is all there).
- `rasterFor` reads the box when it is called: call it once the place-holder is in the page and laid out.
- A raster nobody takes must be closed (an `ImageBitmap` holds decoded pixels): PreviewShot closes the early one when
  there is no stage.
- A picture's edit (AS-6) is drawn from the whole photo (`picturePart`, lib/warp.ts) so the part kept is sharp; the
  layer's key holds the edit, so a change decodes it again. `sharper` keeps the edit (`photo.edit`).

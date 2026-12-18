# `src/lib/splat.ts`

Drawing a Gaussian splat (GS-1) with Spark 2.4 (MIT, World Labs, https://sparkjs.dev) on three.js 0.187 (MIT).
`SplatStage` draws one splat on one canvas from one view; `splatStill` makes a PNG of a view, one at a time.

- **Used by:** `screens/EditSplat.svelte` (live, dragged), `SplatShot.svelte` (the playing preview), `SplatStill.svelte`
  (the tile) and `lib/splatsmall.svelte.ts` (the timeline's blocks), each through `import()`.
  **Tests:** `tests/e2e/splat.spec.ts`.

## Rules and pitfalls

- Only ever `import()`ed: three.js and Spark are about 1 MB compressed (their own chunk, `splat-*.js`), never in the
  start-up download (`npm run size`). Spark runs under the site's content policy as it is: its worker is a blob: URL
  and its WebAssembly needs 'wasm-unsafe-eval', both already allowed (lib/csp.md).
- A file is read and unpacked once per blob URL (`take`/`give`, counted), and each stage draws its own copy of the
  unpacked splats: what is on the graphics card belongs to one WebGL context, and a second canvas drawing the first
  one's `PackedSplats` drew nothing (found in splat.spec).
- Spark finishes loading and sorts only while frames are drawn, so a stage draws every frame while it lives
  (`setAnimationLoop`). A picture is taken only once `settled` says every splat is in and sorted for the view
  (`activeSplats`, `sorting`): after the first `update` alone the tile was black about one time in three.
- Pictures are made one at a time (`line`), each on a stage of its own that is destroyed after it: a WebGL context
  each, kept, would run out (Chrome keeps 16). A stage reused for a second picture (after letting the first splat
  go) sometimes never sorted it: Spark's `update` stalled, and every picture queued behind waited for ever (CI on
  PR 899, then 4 in 8 locally at 8 workers). A picture whose `stop` aborted before its turn is skipped.
- Reading the picture back waits for every frame the graphics card still has to draw: the stage stops drawing
  (`hold`) before `toBlob`, and pictures are asked at the size shown. A 1280 × 720 clip on top took ~30 s to read
  back in software rendering under load (CI), holding every picture behind it; 640 × 360 took at most ~10 s.
- An unpacked file lingers 30 s after its last stage lets go (`LINGER`): the tile, the block and an export each draw
  it in turn. The cache is by blob URL, so two screens with their own URLs of one file unpack it twice.
- The camera's near and far follow the view's distance: fixed, a whole room seen from afar or a tiny splat close up
  was cut off.
- `settled` takes the picture once some splats are drawn and none are being sorted, two rounds running, or after
  15 s whatever is there (each `update` is also cut off at that time, so a stalled one can't hold the line) (a very big file on a slow computer may come out half drawn: say so if seen).
- `kept` (preserveDrawingBuffer) for a canvas something else copies: the still's, and the preview's stage
  (lib/shotstage.ts copies it on each `frame` event, as a reversed clip's canvas).
- A file Spark can't read (a .ply that is a mesh, a damaged file) throws from `load`: the screens show its chip or
  say it can't be drawn, never an error.

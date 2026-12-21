# `src/lib/splat.ts`

Drawing a Gaussian splat (GS-1) with Spark 2.4 (MIT, World Labs, https://sparkjs.dev) on three.js 0.187 (MIT).
`SplatStage` draws one splat on one canvas from one view; `splatStill` makes a PNG of a view, one at a time.

- **Used by:** `lib/video.ts` (the video's frames, GS-3), `screens/EditSplat.svelte` (live, dragged), `SplatShot.svelte` (the playing preview), `SplatStill.svelte`
  (the tile) and `lib/splatsmall.svelte.ts` (the timeline's blocks), each through `import()`.
  **Tests:** `tests/e2e/splat.spec.ts`.

## Rules and pitfalls

- Only ever `import()`ed: three.js and Spark are about 1 MB compressed (their own chunk, `splat-*.js`), never in the
  start-up download (`npm run size`). Spark runs under the site's content policy as it is: its worker is a blob: URL
  and its WebAssembly needs 'wasm-unsafe-eval', both already allowed (lib/csp.md).
- A file is read and unpacked once per blob URL (`take`/`give`, counted), and each stage draws its own copy of the
  unpacked splats: what is on the graphics card belongs to one WebGL context, and a second canvas drawing the first
  one's `PackedSplats` drew nothing (found in splat.spec).
- Each copy gets its own `extra` holding only the arrays (`sh1`, `sh2`, `sh3`: a real capture's colour by direction,
  `f_rest_*` in a .ply). Spark keeps its textures in `extra` and `dispose` throws them away, so a shared `extra`
  left every other stage black once one was let go: the Edit window, then the tile and preview after a move (Kiva's
  capture, 2026-12-19). Test splats carry `f_rest_*` for this (splat.spec).
- Spark finishes loading and sorts only while frames are drawn, so a stage draws every frame while it lives
  (`setAnimationLoop`). A picture is taken only once `settled` says every splat is in and sorted for the view
  (`activeSplats`, `sorting`): after the first `update` alone the tile was black about one time in three.
- Pictures are made one at a time (`line`), each on a stage of its own that is destroyed after it: a WebGL context
  each, kept, would run out (Chrome keeps 16). A stage reused for a second picture (after letting the first splat
  go) sometimes never sorted it: Spark's `update` stalled, and every picture queued behind waited for ever (CI on
  PR 899, then 4 in 8 locally at 8 workers). A picture whose `stop` aborted before its turn is skipped.
- Every canvas of the page shares the graphics card, and anything read back (a picture's `toBlob`, Spark's sort of
  the splats for a new view) waits behind every frame already asked of it. So a picture's stage (a still, the
  video's) is not `live`: it draws only in `settled`, never every frame. Drawn every frame, a 1280 × 720 clip on top
  took ~30 s to read back in software rendering under load (CI), and the video's frames waited up to 20 s each for
  their sort (GS-3). Pictures are also asked at the size shown.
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
- `splatThumb` (AS-38b): a splat's start view for an asset browser's tile, 640 × 360, made once and shared
  (lib/madepics.ts). Here, not in lib/storystills.ts, so lib/tilepics.svelte.ts reaches it with `import()` and the
  start-up download stays under its ceiling.

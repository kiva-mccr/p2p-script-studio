# `src/lib/splat.ts`

Drawing a Gaussian splat (GS-1) with Spark 2.4 (MIT, World Labs, https://sparkjs.dev) on three.js 0.187 (MIT).
`SplatStage` draws one splat on one canvas from one view; `splatStill` makes a PNG of a view on one kept canvas.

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
- Pictures are made one at a time on one canvas (`line`): a WebGL context each would run out (Chrome keeps 16).
- `kept` (preserveDrawingBuffer) for a canvas something else copies: the still's, and the preview's stage
  (lib/shotstage.ts copies it on each `frame` event, as a reversed clip's canvas).
- A file Spark can't read (a .ply that is a mesh, a damaged file) throws from `load`: the screens show its chip or
  say it can't be drawn, never an error.

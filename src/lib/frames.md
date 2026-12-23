# `src/lib/frames.ts`

A video's frames as pictures (RL-1): `framesAt` (many moments of one file) and `frameAt` (one, with the length), read
by Mediabunny's `CanvasSink`, the decoder the video export (lib/video.ts) and reversed clips (lib/backwards.ts)
already use.

`stillsAt` (AR-4) runs `framesAt` in a worker (`frames.worker.ts`) and hands back small ImageBitmaps; `stillAt`
(AS-14a) one still and the video's length, for a video's picture (lib/preview.ts).

- **Used by:** `lib/preview.ts` (a video's still, `stillAt`), `lib/clipmedia.ts` (the Edit window's filmstrip, `stillsAt`), `screens/SharedFiles.svelte` (skimming a video, `stillsAt`),
  `lib/editmedia.ts` (`picture`: a video's frame in the Resolve / Premiere zip and the video export).
  **Tests:** `tests/e2e/previews.spec.ts`, `tests/e2e/clipedit.spec.ts`, `tests/e2e/editexport.spec.ts`.

## Rules and pitfalls

- Before it, each of the three sought a hidden `<video>` and waited for `seeked`, which on a busy page came before the
  frame (PB-7b's `onFrame` / `frameThere`, and flaky e2e runs). A decoded frame is there when the promise ends.
- null when WebCodecs can't decode the file (or it can't be read, or mediabunny's chunk can't be loaded: a tab left
  open across a deploy asks for a chunk the site no longer has, CR-12, so the import is inside the `try`): the caller then seeks a `<video>` as before, the
  one fallback. Tests reach it with `noWebCodecs` (tests/e2e/folder.ts), which takes `VideoDecoder` away.
- Frames come at the video's own size, turned as the file says (as a `<video>` shows them): callers shrink or crop.
- `poolSize: 0`: each frame is its own canvas, so a filmstrip's ten can be kept; the input is disposed at the end.
- A time before the first frame is asked for at the first frame; past the end, at the last.
- mediabunny is imported only here when a frame is wanted (`await import`), never on the app's first load.
- AR-4: on the page, `framesAt` draws each frame at the file's size, and a 4K clip's ten stills froze the page 12
  times as the Edit window's filmstrip filled (up to 125 ms, slowed 4×; nothing of ours in them, the frames' drawing
  itself). `stillsAt` does it in a worker, `width` px wide (CanvasSink's own resize): 2 to 6 short ones. The strip
  fills a little later at full speed in the test browser (1 s to 2 s: the worker starts and loads Mediabunny), never
  holding the page. Without WebCodecs on the page it answers null at once, so the `<video>` fallback runs (the
  worker would have none either; `noWebCodecs` takes it from the page only).
- AS-14a: one worker serves every ask, each answered by its id, and goes after 5 s with nothing asked. Starting one
  per video (each loading Mediabunny again) made Reuse a file's first look through 276 videos 4 s slower than
  drawing them on the page. If it breaks (its file gone after a deploy) every ask waiting gets null, so the
  `<video>` fallback runs, and the next ask starts a new one.
- DR-3b: `clearVideo(file)` says whether a video is see-through (lib/seethrough.md). `framesAt` and `frameAt` keep a
  frame's see-through only when asked (`clear`): the export's stills ask (lib/reel.ts); tiles, the filmstrip and the
  Resolve / Premiere zip don't, so a see-through video is on black there, as before.

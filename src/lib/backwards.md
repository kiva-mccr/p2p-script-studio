# `src/lib/backwards.ts`

A video played backwards, smoothly (Kiva, 2026-12-10: sped up and reversed, clips were "chunky"). `backwards(url,
width)` opens the file with Mediabunny and gives `frame(t)` (the frame at `t` seconds into the file, or null while
its chunk is decoded), `warm(t)` and `close()`. `paint(out, frame)` draws a frame on the canvas shown over the paused
element and fires `frame` on it. `chunked` is the chunks' bookkeeping, apart so a test drives it.

- **Used by:** `screens/MediaPlayer.svelte` (as edited, reversed: Preview, the tiles, the timeline's preview),
  `screens/EditClip.svelte` (the Edit window's stage). **Tests:** `tests/unit/backwards.test.ts`,
  `tests/e2e/clipedit.spec.ts` ("a clip sped up and reversed plays smoothly…").

## Rules and pitfalls

- Library: Mediabunny (MPL-2.0, already the export's decoder, lib/video.ts), `CanvasSink.canvases(start, end)`.
  Nothing new is added. Its `canvasesAtTimestamps` decodes each packet at most once only for times in order, so
  backwards it would decode from the keyframe for every frame, as the old seeking did.
- Decoded forwards in half-second chunks (`CHUNK`): the chunk on show, then the two before it in the file (played
  next), then the warm one (the cut's end, where a loop or a replay starts). Chunks further away are let go, so a
  long clip holds about four chunks of frames at the size shown (`width`, rounded up to 128 px, never wider than the
  file): about 30 MB at 640 px.
- One chunk is decoded at a time; a chunk no longer wanted stops part way. A chunk that can't be decoded counts as
  empty and isn't asked again: the caller keeps the frame it last drew.
- Until the first frame is there, or where the browser can't decode the file this way (`backwards` gives null), the
  callers step the paused element back a frame at a time, as before. The canvas is hidden until it has a frame.
- The blob URL is fetched (`connect-src` allows `blob:`): the file is already in memory, nothing is read again.

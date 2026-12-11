# `src/lib/backwards.ts` (and `backwards.worker.ts`)

A video played backwards, smoothly (PB-12; Kiva, 2026-12-10: sped up and reversed, clips were "chunky").
`backwards(url, width)` opens the file in a worker and gives `frame(t)` (the frame at `t` seconds into the file, an
ImageBitmap, or null while its stretch is decoded), `warm(t)` and `close()`. `paint(out, frame)` draws a frame on the
canvas shown over the paused element and fires `frame` on it. `chunked` is the stretches' bookkeeping, apart so a test
drives it.

- **Used by:** `screens/MediaPlayer.svelte` (as edited, reversed: Preview, the tiles, the timeline's preview; opened
  on the first play backwards, or in the timeline's preview while still paused, PB-25),
  `screens/EditClip.svelte` (the Edit window's stage). **Tests:** `tests/unit/backwards.test.ts`,
  `tests/e2e/clipedit.spec.ts` ("a clip sped up and reversed plays smoothly…", "…decoded before Play…").

## Rules and pitfalls

- Library: Mediabunny (MPL-2.0, already the export's decoder, lib/video.ts): `EncodedPacketSink` for the key frames'
  times, `VideoSampleSink.samples(start, end)` to decode, `drawWithFit` (which turns a phone's video upright).
  `canvasesAtTimestamps` decodes each packet at most once only for times in order: backwards it would decode from the
  key frame for every frame, as the old seeking did.
- A stretch is from one key frame to the next: it can only be decoded from its key frame, so stretches of a fixed
  length (half a second, the first try) decoded the same frames again and again. Camera files have key frames 1 to
  8 s apart (the big example's raindrop.mp4: 8.3 s): a stretch is decoded whole before its last frame, the first
  shown backwards, is there.
- In a worker: decoding on the page took the frames the playhead and the page needed (Kiva saw both stuck).
- The order: the warm stretch (the cut's end, where it starts) before anything is played, then the one on show, then
  the one before it. A decoder slower than the playhead (a long stretch at 4× on a slow computer) skips to the
  stretch the playhead will be in once it is decoded, at most two back: before, it decoded a stretch already gone by,
  threw it away and started the next one late, so the picture never moved ("stuck at the start", Kiva, 2026-12-10).
- Sped up, only one frame every `rate / 60` s of the file is drawn and handed over (a screen shows about 60 a second);
  the rest are decoded and dropped. Frames are at the size shown (`width`, never wider than the file).
- Until the first frame is there, or where the browser can't decode the file this way (`backwards` gives null), the
  callers step the paused element back a frame at a time, as before. The canvas is hidden until it has a frame.
- The blob URL is fetched (`connect-src` allows `blob:`) and the Blob handed to the worker: nothing is read again.

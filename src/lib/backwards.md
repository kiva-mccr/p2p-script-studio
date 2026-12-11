# `src/lib/backwards.ts` (and `backwards.worker.ts`)

A video played backwards, smoothly (PB-12; Kiva, 2026-12-10: sped up and reversed, clips were "chunky").
`backwards(url, width)` opens the file in a worker (which also says the file's length) and gives `frame(t)` (the frame at `t` seconds into the file, an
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
- PB-26 (the big example's snowplough, 2026-12-11: one key frame in 8 s, in a collage, stood still its whole row on
  Kiva's computer): a stretch longer than the playhead's next few seconds is handed over a part at a time from its
  end (`AHEAD` s of playing, at least `SHORTEST` s of the file, longer when it goes back fast or decoding was slow).
  Each part is decoded from the key frame again but only its own frames are made into pictures (a third of the work
  in the test browser), and the part before is asked for while the playhead still has `took + 0.5` s to go. Parts of
  one stretch join into one list. A playhead past a part's top (a seek, a longer cut) starts that stretch anew. With
  the file's length unknown the whole stretch is decoded, as before parts. "backwards: decode" (lib/sense.md) times each.
- `early(list)` (PB-26): the timeline opens the reversed clips of the two shots after the one on show
  (lib/previewhost.svelte.md `backSoon`), by path, as wide as the widest a player asked for (640 px × the pixel ratio
  before any); `taken(name, width)` gives one to the player that shows it (MediaPlayer's `name`), or null when it is
  narrower than asked (then it is closed and the player opens its own); one that couldn't open is opened again by
  the player. One no longer coming is closed; `early([])`
  as the timeline goes.
- Until a player's first frame is drawn (still decoding), the element is stepped back as where it can't be decoded:
  before PB-26 it stood on the cut's end.
- The blob URL is fetched (`connect-src` allows `blob:`) and the Blob handed to the worker: nothing is read again.

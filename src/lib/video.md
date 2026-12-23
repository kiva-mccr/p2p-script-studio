# `src/lib/video.ts`

The storyboard timeline as a video (SB-3, board 70): `makeVideo` draws the Resolve / Premiere plan (lib/editxml.ts,
V1 and the captions) frame by frame on a canvas, mixes the takes (and, if asked, videos' own sound) into one mono
track, and encodes both in the browser with WebCodecs, packed by mediabunny. `frame` draws one moment for the preview
with the same code; the clips are read and stepped through by lib/reel.ts. Small helpers: `frameSize`, `videoFrame`, `videoFps`, `videoBits`, `megabytes`, `itemAt`,
`wrap`, `tries`. Text over the picture (subtitles, on-screen titles) comes from lib/videotext.ts.

- **Used by:** `screens/ExportVideo.svelte`, `screens/VideoPreview.svelte`. **Tests:** `tests/unit/video.test.ts`,
  `tests/e2e/video.spec.ts`.

## Rules and pitfalls

- EX-36 Play: `playLive` draws the reel's frames (lib/reel.md) on the preview's canvas, following a clock (the
  file's sound, `liveSound`, a WAV of `mix`, played by VideoPreview in the one player: nothing plays a decoded buffer
  of its own, tests/unit/oneplayer.test.ts). A frame it is late for is stepped through, not drawn; more than `LATE` (1 s) behind, it starts a
  new reel at the clock (review: catching up frame by frame only fell further behind). Ahead of the clock it waits:
  stepping once per animation frame ran a 30 fps video at 60 on a light shot, and past its end (review).

- MP4 (H.264, with AAC or Opus) if the browser can encode H.264 at that size, else WebM (VP9 or VP8, Opus); the page
  says when it fell back. A yes from the browser isn't trusted (FX-4: real Chrome says yes to AAC, and an encoder can
  still fail on its first frame, so Save did nothing): `pickFormat` makes three black frames and a little silence
  with each format in turn and takes the first that works. Each format is tried on the graphics card first
  (`hardwareAcceleration: 'prefer-hardware'`, PB-6), then as the browser chooses; `tries` gives the order, and the
  video is made with the same choice as its trial. Test Chromium can't make AAC: tests make it say yes. Test Chromium encodes H.264 (with Opus) but can't play it: tests read the file back with
  mediabunny in Node, never in a `<video>`.
- mediabunny is imported only when a video is made or read (`await import`), so the app doesn't carry it (~760 kB).
- 30 fps unless another rate is picked (#217; NTSC rates exactly, `videoFps`); the frame is 720p or 1080p in the
  script's shape, or a size of your own made even (H.264 needs even sides), whose bit rate is 1080p's by pixels.
  `makeVideo` throws if either is invalid; Export greys Save first. Stills and cards are drawn every frame (cheap); a video clip is decoded in order with `CanvasSink`
  (`canvasesAtTimestamps`), held on its last frame past its end. A video in a collage plays the same way, in its place
  (PB-7; before, it was a still), with its edit (cut, speed, backwards, crop, fitted to its turn: the item's `clips`,
  2026-12-14; before, a collage's videos played uncut and the MP4 differed from the timeline). A video's `into` is
  where it already is when its item starts (the Export page's still preview, `frame`, shows a clip's first frame
  even then: only the saved video moves). AS-12: a collage whose place takes turns comes as one clip per stretch between
  cuts (lib/editxml.ts `stretches`); a video carried over a cut goes on from where it was (the item's `into`, given
  as a plain edit's start), never from its start again. A video it can't decode shows its first frame (via a `<video>`; a grey card if not
  even that) and is listed in `stills`, which the page names; a file that can't be read is a grey card with its name,
  listed in `missing`.
- GS-3: a Gaussian splat plays like a video (`playSplat`): drawn live a frame at a time by lib/splat.ts at the size
  it fills (its place's box, else the frame), gliding from its view to its end view over the item's time. Each frame
  waits for Spark to sort the splats for its view (`settled`), so it is whole; a held view is drawn once. The page's
  still preview (`frame`) shows the splat's 16:9 still. A splat in a collage is still drawn as a still.
- Sound is given to the encoder a second at a time, about a second ahead of the picture, so the file interleaves.
- The whole mix is one Float32Array (48 kHz mono: about 11 MB a minute), and the file is kept in memory until saved
  (`BufferTarget`, about 20 MB a minute at 1080p). A very long script at 1080p is the memory peak.
- Stop is checked between frames and cancels the output; nothing is saved.
- The page gets a turn every 16 ms of making frames (`breathe`, a MessageChannel task; PB-10). The frames' promises
  are mostly done already, so before it nothing else ran until the end (Kiva's 71 s video froze the page for 60 of its
  85 s). Not `requestAnimationFrame`: it stops in a tab that isn't shown, and the export would stop with it.
- Pictures fit inside the frame on black, never cropped. Subtitles (EX-30) are white on a dark band at the foot, at
  1/22 of the frame's short side, smaller if a line is wider than the frame (upright), each word in its tone (lit
  yellow, later grey, as the preview); the on-screen title is dark on a light band at the top, at most two lines.
- The title's equations are pictures (EQ-2, lib/texpicture.md), made by `titlePictures` before the first frame (in
  `makeVideo` and `frame`), since `paint` can't wait; one with no picture is drawn as `plainTex`. Lines break only at a
  space (an equation and its comma stay together), a line's band is as tall as its tallest equation, an equation wider
  than the room or taller than three lines is drawn smaller. `frame` draws only if no newer call for its canvas
  started meanwhile (two clips clicked quickly: the older could land last). A title with no equation drawn is laid out as before (`drawLines`).
- An edited video (AS-5) picks its frames with `sourceTime` (backwards too: mediabunny takes timestamps in any
  order, more slowly), crops each with `lib/warp.ts`, and its own sound (if asked) is cut, stretched at its pitch, or
  left out when muted or reversed.
- Slowed down (speed under 1), each moment asks the sink for its frame and the one after (`computePacketStats` gives
  the file's frame length) and mixes them by `between` with `globalAlpha` (PB-8; before, every frame showed twice at
  0.5×). The pool holds two canvases, so both are drawn before the next is asked for. Sped up, frames are skipped.
- AS-22: the inset track's clip of the moment is read and played as a picture-track clip is (`ready`, its own `next`), drawn after the picture and before the text (`drawInset`): black in its box, the picture fitted, a thin white edge, as the preview. Its sound is never mixed (Kiva's pick: inset sound off).
- AS-25: `paint` draws every inset track's clip of the moment, bottom to top; the render keeps one reader per track (`overs`), let go when its clip changes and at the end.
- DR-3b: `drawInset` leaves out the black box and the white edge for a clip marked `clear` (a see-through video,
  lib/reel.md): the picture under it shows through. A row's own see-through video is still drawn on the frame's black.

# `src/screens/VideoPreview.svelte`

The video export's preview (SB-3, board 70): one moment of the video on a canvas (drawn by `frame` in lib/video.ts,
the same code that makes the file), the picture track's clips underneath to pick the moment, and, once made, the
video itself playing. While a video is being made: the progress and Cancel (AU-13: Stop is only for playing). Its player claims the
one sound (lib/onesound.ts).

- **Used by:** `screens/ExportVideo.svelte`. **Tests:** `tests/e2e/video.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A splat's block (KP-89) is labelled with its own file name, not the "-edited.png" the Resolve/Premiere export
  gives it, and its thumbnail is its view on the first clip that shows it, drawn small by `splatStill`.
  A picture not begun when the files change or the page goes is never drawn (`stop`): pictures are made one at a
  time, and the tiles' would wait behind it.
- Full screen (PX-3) takes `.watch`, the picture and its bar, not the blocks under it (they would show over it).
- The saved video plays with the site's plain player bar under it (PX-2, `PlayerBar`), not the browser's controls;
  Play's own sound (EX-36) is a bare `MediaPlayer` with no bar, and Stop stays the outline button.
- EX-36 Play (Kiva's pick, drawn live): ▶ on the still plays from the block picked (`playLive`, lib/video.md) on the
  same canvas, at a third of the frame; "Playing · time / total" and Stop sit under it, and the block being played is
  the one pressed. Its sound (`liveSound`, the file's mix as a WAV) plays in a bare `MediaPlayer kind="audio"`, and the
  picture follows that element's time. The element pausing (Stop, the end, another sound taking its turn) ends it, as
  do a click on a block and any change to the plan, the settings, the text or a newly made video. The WAV is kept
  for the next Play while the plan and the videos'-sound tick stay the same (review: a long script's mix is big and
  slow), and freed when they change or the preview goes. `live` is `$state.raw`: a proxy of the player never equalled the
  one ending, so Stop left "Playing" up (found by the e2e test).

- The canvas is drawn at a third of the frame's size, so picking is quick; cards and captions scale with it.
- The moment shown is half a second into the clip (or its middle), so a caption that starts with the clip shows.
- A video clip shows its first frame here (the file plays it).
- Each clip has a tiny picture (#220, board 82, EX-23), made once per file with `makePreview` (two at a time, as
  Assets) and revoked when the preview goes: a picture's small copy, a video's first frame (a hold after it too), a
  collage's first picture; a card a grey square. Never a `<video>` per clip (AP-39).
- Very many clips (the user's condition): each clip is a size container. Under 64 px the picture shows alone (the
  name stays in the hover text), under 20 px only the name's clipped text, under 12 px no padding. `.clips` has
  `overflow-x: clip`, so a clip thinner than its own border can't push past the row (or widen the page).
- The made video's object URL belongs to the export session (lib/exportsession.svelte.md): freed when a newer one is made or the screen closes.

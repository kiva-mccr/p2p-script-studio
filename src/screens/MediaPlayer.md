# `src/screens/MediaPlayer.svelte`

The one player (CR-8): every video or sound a screen plays from a file. Three ways to use it:

- **Bare** (`bare`, or `kind="audio"`): the element alone with no controls, played by the screen (it gets the element
  from `onMedia`; the site's player bar, `PlayerBar.svelte`, since PX-1/PX-2: no browser controls are left). `time`, `on` and `length` can be bound.
- **As edited** (`playing`): a video played as its edit says (AS-5): from the cut's start to its end, at its speed
  (times `rate`), muted, backwards, cropped or flattened. Paused, a still (`poster`) shows cropped the same way.
- **Following** (`follow`): a video with no edit that keeps to someone else's clock (the timeline's preview): it plays
  while `playing` and is put at `at`.

- **Used by:** `screens/Preview.svelte` (a file's video, edited or not, and its sound), `PreviewShot.svelte` (the
  timeline's preview), `LookBig.svelte` (a file looked at big, AS-16b), `SoundWave.svelte` (a sound tile's waveform, AS-16d), `VideoPreview.svelte`, `VoicePreview.svelte` and `Subtitles.svelte` (Export), `Editor.svelte` (the takes' player).
  **Tests:** `tests/unit/oneplayer.test.ts` (no other screen draws a `<video>` or `<audio>`), `tests/e2e/previews.spec.ts`,
  `clipedit.spec.ts`, `catchup.spec.ts`, `timeline.spec.ts`, `video.spec.ts`, `voice.spec.ts`, `subtitles.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Not here, each for a reason: the Edit window's stage (`EditClip.svelte`: it goes round and round the cut, reads the
  edit afresh every frame and draws its handles on the picture). It takes its turn through lib/onesound.ts.
- A take's sound plays here since AR-5: the Editor draws one bare `<audio>` with `led` and no `url`, and
  lib/takesound.ts puts each take in it for the script's player. `led`: whoever leads it takes the turn itself, so
  the element doesn't claim (it would pause the player that started it).
- Whatever makes sound takes its turn (`claimMedia`, AU-13); `muted` never does. The timeline's preview is `muted` and
  plays under the script's player: claiming there paused the script about a second into playing (Kiva, 2026-12-08).
- Sensors (AR-11b): "video: start" (play() until it plays), and following, "video: drift" (once a second, how far
  the video is from the script's clock) and "video: resync" (each time that was over half a second and it was put
  back). Inside the effects they run in `untrack`, or the effect would depend on the sensors' conditions.
- Bare, the element has no wrapper and none of this file's styles: the screen sizes it with `:global(video)` (or
  `audio`) under a class of its own.
- Bare, `on` is false once ended; `time` is read every frame while it plays (`timeupdate` comes only four times a
  second). `length` is the element's own `duration` (NaN until known, Infinity for a recorded webm): nothing is
  sought to find it, as that would move a player the user is watching.
- In the timeline's preview the video is unseen and drawn on a canvas instead (PB-11, lib/shotstage.md), cropped
  there; the CSS crop below is what Preview and the tiles show.
- Crops are a CSS `matrix3d` on the `<video>` drawn at the file's own size (transform-origin 0 0), inside a box of the
  cropped picture's shape: the GPU straightens it, nothing is drawn by script.
- Past what an element plays (lib/media.ts `playable`: a clip over 16× or under 1/16×, uncapped 2026-12-14), as
  edited it stays paused and is sought to where its clock is, a seek at a time and only once the frame wanted
  moves on (`SEEK_STEP`); its clock is never behind the row's `at`; the
  timeline's stage copies each sought frame (lib/shotstage.ts `seeked`). Choppier than playing, but on time.
- Browsers can't play backwards: reversed, the element stays paused (always muted) and the file's frames, decoded
  ahead by lib/backwards.ts on the first play backwards, are drawn on a canvas over it as the clock runs (`onFrames`
  hands the canvas to the timeline's stage). Until the first frame is there, or where the file can't be decoded that
  way, the element is stepped back a frame at a time, which was "chunky" sped up (Kiva, 2026-12-10): every seek
  decodes from the last keyframe.
- The end of the cut is watched every animation frame. A clip that `repeats` (AS-21) is put back to its cut's start
  there and played on (played again if the file's end had ended it); stepped or backwards its clock is taken round
  the cut (`looped`); `start` and `catchUp` take the row's time round it too. It never calls `onEnded`.
- PB-25: `warm` (the timeline's preview) opens the backwards decoding while still paused, once the file's length and
  the box's width are known (the width sets the frames' size), so the cut's end is decoded before Play or the cut;
  opened on the first play, a reversed clip stood about 210 ms on its first frame. Not on Preview or the tiles: a
  worker and a whole stretch decoded for each reversed tile on screen.
- PB-26: `name` (the file's path, from PreviewShot) takes the decoding the timeline opened two shots ahead
  (lib/backwards.md `early`) instead of opening its own. The element is stepped back until the first frame is drawn
  (the code did so only where the file couldn't be decoded, though this note said so: the snowplough stood still).
- Reversed, the canvas has `data-running` while its clock runs: the picture sensors (lib/pictures.md) read it to know
  frames should be coming.
- `onReady`: as edited, once it has sought to the cut's start; following, once its first frame can be drawn (or it
  can't be decoded). That is when the timeline's preview shows the new layer.
- PB-21: as edited, `onReady` waits for `seeked` with a frame there (`sought`), never only for the seek being asked.
  Called as the seek was asked, the timeline's preview showed the layer while the video was still seeking, with no
  frame to draw: black once the shot under it went, 0.12 to 0.38 s on Kiva's computers each time the big example came
  back to its first shot (a 4K clip cut from 0:10) after its last row, and at the first shot after opening.
  timeline.spec.ts holds it.
- Following: never `autoplay`; an ended clip, or one the browser can't decode (`error`), isn't played again on each
  tick (PB-13: an undecodable video was asked to play on every frame, 120 times a second on Kiva's computer); it is
  put at `at` while paused, and while playing only when over half a second off (PreviewShot.md).
- `onMedia` and `onReady` are called inside `untrack`: an attachment runs in an effect, and a screen's state read in
  those would run it again.
- Following, a clip that has run out while its row goes on (the clock past its end, the video at its end) is left
  on its last frame: it was sought past its end, and played again, on every frame (PB-14's reading; timeline.spec).
  With no `at` (a layer going out, PreviewShot.md) it is never sought.
- Following (PB-1): under half a second off while playing, it runs up to 10% faster or slower until it's back (under
  20 ms it is left at the speed asked); only over half a second is it sought. `at` comes every frame now.
- PB-4: as edited, the `<video>` has `disablepictureinpicture` (Edge drew its picture-in-picture button over the
  timeline's preview on hover). Uncropped and not `natural`, `.frame.fit` is the whole box and the picture fits it with
  `object-fit: contain`, laid out in the same frame as a resize; cropped or natural it is still sized from the box's
  measured size (`shown`), which the crop's matrix needs.
- AS-12: `start` puts an edited clip that far into its cut as its file loads (read once), for a collage's video
  whose player is made at a cut in another place, mid-film; kept 0.1 s short of the cut's end, or `run` would take it
  as run out and start it again. Without it an edited clip beside a turning place went back to its start at each cut.
- PB-24: as edited, the clip runs on its own clock, so one that waited (its file's bytes came slower than it plays: a
  4K clip on Kiva's first computer stood 2.2 s and stayed behind its row to the end) never came back. Playing, it is
  put at `at` (the shot's seconds, PreviewShot hands it every frame; a collage without turns gets the row's time
  since PB-24a, one with turns each picture's own) once it is over half a second behind
  ("video: resync" with `edited`). Only behind: a row's clock that stands (a take stalling, PB-19) would pull a clip
  that is ahead back again and again. Never while it still waits (`readyState` under 3), seeks, is paused or failed,
  nor within a second of its last seek ending: on a slow drive a seek asked every second could keep it seeking for
  ever. Past the cut's end it is put at its last frame, and the end check pauses it. Paused, an edited clip still
  isn't put at `at`. Not caught up: a collage with no turns, which is handed no `at` (lib/previewhost: its videos
  simply follow the player).
  catchup.spec.ts holds it with a MediaSource that holds the file back (today's code stayed 2.8 s behind). A slowed
  CPU never made it wait: frames are dropped and the clock goes on.
- "video: waiting" (PB-24): from the element's `waiting` while playing until `playing`, `pause`, `emptied`, `ended` or `error`. `ahead`
  is the seconds of file it had loaded past where it stood (about none: the file came too slowly; plenty: the decoder
  or the graphics card held it), `seek` whether a seek brought it.
- KP-66: following and paused, it is put at `at` only when it isn't there already. Set on every run of the effect, a
  seek that hadn't ended started over and never ended, so a player made ready ahead had no frame till it played.

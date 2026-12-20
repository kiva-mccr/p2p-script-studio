# `src/screens/PreviewShot.svelte`

The playing preview's picture(s), inside the storyboard timeline's preview (`.screen`): the sequence's shot of the
moment, a collage's all, or a hold's last picture. Its own file so Timeline.svelte doesn't grow.

- **Used by:** `screens/Timeline.svelte`. **Tests:** `tests/e2e/timeline.spec.ts` (the cut test).
- **Tour:** none.

## Rules and pitfalls

- KP-89: a splat's layer shows after a second whether or not it is drawn, so until SplatShot's `onReady` a
  "Reading the splat…" chip (`.reading`, a `.vid`) stands over it rather than black.
  One that can't be drawn (`onFail`) says "This splat can’t be drawn here.", as the Edit window does.
- PB-11: the pictures are drawn on one canvas by `lib/shotstage.ts` (Pixi.js; read its note). The layers here stay
  in the page as place-holders: they lay the pictures out (`.pic` for a photo, `.cut` for a video) and play the
  videos through `MediaPlayer`, unseen (`.gl`), and the stage draws each picture in its place-holder's box. Everything
  below about layers, readiness and order still holds; "decoded" for a photo now means the stage has it. `stage` is
  null while Pixi is coming and false with no WebGL: then (and for a GIF, which must move) a picture is an `<img>` as
  before. A file-name chip or a GIF in a layer not on show is hidden, as nothing opaque covers it any more.

- Issue #260: swapping a keyed `<img>` (or `<video>`) at a cut flickered black, as the browser drew the new element
  only once decoded. Folded, the pictures' blob URLs are only made when playing starts, so the next shot was never
  decoded before its cut. Each shot is now a layer over the last, `opacity: 0` until every picture in it is ready
  (`img.decode()`, a video's `onReady` from `MediaPlayer`); then the older layers go. `data-ready` marks a shown layer (tests use it).
- A picture that can't be decoded counts as ready, and none keeps the old shot for more than a second (`late`).
- A layer with no blob URLs (no pictures, or a missing file's name chip) shows at once. The card (`.pcard`, a row
  with no pictures or a placeholder) and the tag are Timeline's, drawn above the layers (`.pcard` is `relative`).
- A video follows the player (SB-25 fix, Kiva, 2026-12-08), never `autoplay`: since the preview is there paused too,
  autoplay played a clip as soon as a block was clicked, and it had run out by the time Play was pressed. `playing`
  plays and pauses it (`MediaPlayer`, `follow` for one with no edit); `at` (seconds into the shot, from Timeline's
  `onScreen`) puts it at the playhead's moment while paused, and while playing only when it is over half a second off
  (a seek). An ended clip isn't played again on each tick. An edited video isn't put at `at` yet.
- A video plays at the script's speed (AU-15): `MediaPlayer`'s `rate` sets its `playbackRate` (and follows a change); it's muted,
  so the pitch doesn't matter.
- The layer's key is its paths, whether each has a URL, and the edits: the same picture over a cut (a hold after its
  row) keeps its layer. A layer keeps the URLs it was made with, so a video's URL moving to its copy in memory (PF-22)
  mid-shot doesn't restart it.
- Every video plays through `MediaPlayer` (CR-8); an edited one's (AS-5) layer shows once it has sought to the cut's start (or after a
  second). The edit is in the layer's key, so a change makes a new layer.
- PB-1: `next` (the shot after this one, from `nextCut`, lib/previewhost.svelte.ts) is made ready as a layer under the one on show
  (`ahead`, z-index 0): its pictures decoded and a video paused at `next.at`. When `paths` turns to it, it only comes
  to the top (a higher z-index) and shows on that frame, every picture in it together. Order is by `z`, never by the
  layers' places in the page: moving a `<video>` in the page pauses it. Layers sit in `.shots`, its own stacking
  order, so the card, tag and words stay above them. A layer made ready ahead is never `data-ready` (tests count those).
- Sensor "preview: cut" (lib/sense.md): ms from a shot being due to it on screen, `ahead` when it was made ready.
  AR-10l split it: "preview: start" (Pixi's file and `makeStage`, from the preview showing), "preview: decode" (a
  photo read and decoded, `kind` its ending) and "preview: draw" (lib/shotstage.ts). A cut on screen is about the
  slower of start and decode, plus draw.
- PB-17: each layer's `due` and a video's edit speed go to the stage for the picture sensors (lib/pictures.md).
- AR-10l: a photo starts decoding as soon as its place-holder is there (`rasterFor`, lib/raster.md), not once the
  stage has come: the first shot after the timeline unfolds waited for Pixi, then for its file. With no stage, the
  early bitmap is closed.
- PB-25: every video is `warm` (MediaPlayer.md): a reversed one starts decoding backwards while its layer is on show
  paused or made ready ahead, so it moves from Play or its cut (it stood about 210 ms).
- PB-14: only the layer of the shot of the moment (`layer.key === key`) follows `at`. `at` changes with `key`, before
  the layers' effect has brought the new one to the top, so going by the top layer still handed the outgoing clip the
  new shot's time for one go, and it was sought (2.9 s and 6.5 s in Kiva's reading) just as the new one started.
- PB-3 (Kiva's pick, 2026-12-09, from the mock-up's 33 and 67 ms): a cut is a one-frame blend. A layer shown gets
  `.in`, a 33 ms fade in from transparent (`BLEND`), over the layers under it, which go only once it has ended
  (`BLEND` + 30 ms); before, they went at once. None with "reduce motion" set. Preview only: the exported video's cuts
  stay instant.
- The file-name chip (`.vid`, a picture with no URL yet) is `data-hide`: a file's name is the script's, so Feedback's
  Cover hides it (lib/feedback.md). Since PB-1 a layer made ready ahead can hold one while its URL is still coming,
  and Cover's test caught it showing "zoom-sketch.svg" in Review (CI, PR 511).
- AS-12: `ats` (and `next.ats`), each picture's own seconds, is used in place of `at` when given (a collage where one
  place's pictures take turns): a layer's videos are not all at the same moment of their own film.
- AS-6: a picture's turn and crop (its `edits` entry; previewhost.svelte.ts now keys every file's edit, not only a
  video's) go to `rasterFor` and the stage's `photo`. The no-WebGL `<img>` and a GIF show the picture as it is.
- A splat (GS-1) is a `SplatShot` in a `.cut`, its canvas handed to the stage as a reversed clip's is (`seen`),
  ready once its first whole picture is drawn.
- A splat's layer key leaves out its `slot` (GS-2): a row's length changing must not load and unpack the whole
  file again; the shot of the moment reads `slot` from the live `edits` instead of its layer's copy (review).
- Dragging a collage place (Kiva 2026-12-18, "lags and flickers"): the places while one is dragged come as `moving`,
  never in the key, and only the shot of the moment draws them; with the places in the key, every move made a new
  layer, loading every video and decoding every photo again, then fading it in. When only the places change and no
  layer was made ready for it (a drop, a layout picked), the shot on show takes the new key and places and keeps its
  pictures (`pictures`, the key before `\n§`). Two collage rows one after the other with the same pictures in other
  layouts still differ by key, so the second is made ready ahead and cued at its cut (fresh-eyes review). The stage
  is asked to draw again when the places change: a still photo's place-holder moving asks nothing else.

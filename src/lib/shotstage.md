# `src/lib/shotstage.ts`

The playing preview's pictures on one canvas, drawn by the graphics card through Pixi.js (PB-11; Kiva's pick,
2026-12-09, after "pixelated, then it sharpens" on photos and videos). `makeStage(host)` puts a WebGL canvas in the
preview and gives a `Stage`: `arrange` (the layers now: which is on show, which is made ready ahead), `photo` and
`video` (a picture in a place-holder element's box), `take`, `destroy`. Null where the browser has no WebGL.

- **Used by:** `screens/PreviewShot.svelte` (imported when a preview first shows). **Tests:**
  `tests/e2e/timeline.spec.ts` (the cut, the blend, a photo at the size shown, a resize, no WebGL),
  `tests/e2e/clipedit.spec.ts` (a video whole, cropped, flattened); they read the screen's colours (`colourAt`).

## Rules and pitfalls

- DR-2: `redraw` on the canvas draws now, for a copy taken in the same go (the canvas keeps no picture), and
  lib/sharpens.ts's entry draws it `wide` px across first: `boost` multiplies the screen's pixels in `draw`, so photos
  are decoded again and videos' frames handed over at that size, exactly as for a bigger preview. It waits for the
  photos (3 s at most) and what it returns sets `boost` back. Only a copy uses it: never the preview's own drawing.
- Library: Pixi.js 8 (MIT, released monthly), 95 kB compressed in its own chunk. Others looked at (2026-12-09):
  Diffusion Studio Core (a watermark unless paid), Twick ("sustainable use" licence, React), Etro (GPL), Remotion (paid
  for companies, React), Motion Canvas (no release since early 2025), Revideo (animations written as code).
- `pixi.js/unsafe-eval` is imported first: the page's policy allows no eval, and Pixi otherwise builds its shader
  set-up with `new Function`. Only `WebGLRenderer` is made (no `Application`, no WebGPU, no ticker).
- The page still lays the pictures out: each has a place-holder in PreviewShot's layers (`.pic`, `.cut`), and the
  stage reads its box every drawing and fits the picture inside it, centred. A collage's shape is the layers' CSS.
- Drawn on demand, never on a loop: `ask` draws once in a microtask (so a cut is on the canvas before the browser's
  next frame, and a resize is drawn in the frame it happens), and again each frame only while a blend runs.
- A photo is decoded by `lib/raster.ts` (read its note), for its box; never the whole photo on the graphics card.
  `photo` takes one PreviewShot already started (`early`, AR-10l). A box that grows past that (the big preview)
  decodes it again and swaps it in. A GIF isn't here: PreviewShot keeps it an `<img>` over the canvas, so it still
  moves.
- AR-10l: `warm()` starts a renderer (its WebGL context and shaders: 110-280 ms in the speed run) ahead, in a quiet
  moment (Timeline calls it once a script has pictures), and the next `makeStage` takes it; only one is kept waiting.
  Starting it as the timeline unfolded slowed the first photo's decoding beside it. One never taken is given back
  (`cool`) when the script is left: kept, it held the left script's page in memory (memory.spec.ts caught it in CI).
- Sensor "preview: draw" (lib/sense.md): the drawing after a layer comes on show, once per cut, not every frame.
- Picture sensors (PB-17, lib/pictures.md): while they are on, `read` draws every drawing once more into a 16 × 9 px
  texture, in the same go as the drawing (the canvas keeps no picture afterwards: `preserveDrawingBuffer` is off),
  and asks for its cells (PB-17d: only when lib/pictures.ts's `budget` says a reading is due, the others are
  counted as unread); `fetch` takes them a frame or two later, once the graphics card is done (PB-17c: a pixel
  buffer and a fence, WebGL's own calls beside Pixi's; the framebuffer is bound through Pixi's adaptor so its
  book-keeping stays true). Off, it is one test a drawing. `showing` says what is on show: the top layer's pictures,
  moving while a video's element plays (a reversed one: `data-running` on MediaPlayer's canvas); `partsOf` gives a
  collage's videos their own cells.
- PB-23 (Kiva's work PC: heavy shots at 7 to 8 pictures a second, about 100 ms behind on the graphics card; Kiva's
  idea: "only use real size when rendering and the rest of the time just use enough size for the given preview"): a
  video's frame bigger than it is shown is drawn smaller on a 2D canvas first (`handed`: as wide as shown in screen
  pixels, in steps of 64; the browser's scaling, `medium`), and that canvas goes to the graphics card; a frame shown
  at over three quarters of its own width goes whole, as before (`WORTH`: made smaller it would be scaled, then
  handed over nearly as big), and a flattened one is sized for its longest edge (`stretch`), not the average its
  shape goes by. Measured in the test browser, where the graphics card is the
  processor (as a PC with no hardware acceleration): a 4K frame whole took 89 ms (9 pictures a second), 21 ms this
  way (30); four 1080p clips 23 ms against 8. Leaving out the mipmaps alone saved nothing. A change of the shown size
  (the big preview, a resize) copies the frame again at the new size, paused too. The texture starts as the small
  canvas, never the video (Pixi hands a new texture over whole as it is first drawn: one 4K frame at every cut), and
  is `dynamic`, or its sprite keeps the shape of the size first drawn (the picture showed its left fifth). The video
  export never comes here (lib/video.ts reads the files; rules.test.ts holds it): Kiva's rule, the export keeps the
  real size and every frame. "preview: draw" carries `px`, the pixels handed over in that drawing.
- A video's frames are copied from its element (MediaPlayer's, unseen in the page) on `requestVideoFrameCallback`,
  and on `loadeddata` and `seeked` for a paused one. Its texture has mipmaps, so a frame a step bigger than shown is
  smooth. It is an `ImageSource`, not Pixi's `VideoSource`, which would play and time the element itself.
- PB-18: a frame is asked for again (`requestVideoFrameCallback`) in the video's `play` event. The element is unseen
  (`opacity: 0`), and Chromium hands over an unseen video's frames only every 250 ms unless a frame was asked for
  after it started: every clip stood 250 to 320 ms on its first frame after Play and each cut, then passed over 3 or
  4 frames (Kiva's computers: 180 to 260 ms). The one asked for while it was paused doesn't count. The numbered-clip
  run (tests/speedpictures) went to 17 to 94 ms with no frames passed over; pictures.spec.ts holds the ask.
- A reversed clip is drawn from MediaPlayer's canvas instead (lib/backwards.md), copied on its `frame` event.
- A crop (AS-5) is a mesh of 9 × 9 squares whose corners look up their place in the frame (`squareToQuad`): a
  rectangle exactly, a flattened one bent between the corners. At most 100 corners, so Pixi batches it; a bigger mesh
  uses Pixi's shared mesh shader, which warns when its last texture is destroyed.
- The blend (PB-3) is the layer's alpha: half on its first frame, whole 17 ms later; none with "reduce motion". A
  layer made ready ahead is drawn under the one on show (its pictures are then on the graphics card at its cut), and
  not at all when nothing is on show above it.
- `destroy` gives the WebGL context back at once (`WEBGL_lose_context`): browsers allow about 16, and the preview is
  made again each time it moves between docked and big.
- `data-drawn` on a place-holder (the texture's size: a video's as handed over, PB-23) and `data-mix` on the canvas (how far the newest shot is
  blended in) are for the tests.
- A video's frame is copied whole every time (the size Pixi remembers for the texture is forgotten first, in `draw`),
  never into the texture as it stands. Seen under load (2026-12-09): a paused video said it had a frame before the
  browser could hand it over, the first copy did nothing and said nothing, Pixi noted the size as set, and every later
  copy into the sizeless texture failed as quietly: black on the canvas for good. The test is clipedit.spec.ts's
  "draws a video whole, cropped and flattened", run under load (rules/tests.md).
- AR-1c: a video loaded or sought while paused is copied again for half a second in case the first copy found no
  frame (the black-video rule above), but only on 7 of those 30 frames (`COPY_ON`: frames 1, 2, 3, 5, 9, 17 and 30),
  or until `requestVideoFrameCallback` says a frame came. On every frame, a click on a video's row in Review copied a
  1280 × 720 frame and its mipmaps 30 times: about 300 ms of work slowed 4×, after the click was on screen. A
  picture whose layer has gone (its shot cut away, its place-holder not yet taken) isn't copied at all.
  clipedit.spec.ts counts the copies with `requestVideoFrameCallback` never answering (14 at most for a load and a seek).
- Pixi's `destroy(true)` can give the WebGL context back itself: `loseContext()` runs only if it isn't lost yet, or
  Chrome warns "context already lost" (site crawl 2026-12-18; history.spec.ts).

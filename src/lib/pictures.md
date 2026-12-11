# `src/lib/pictures.ts`

The picture sensors (PB-17; Kiva, 2026-12-10: "sensors that check if unexpected behavior happens on a pixel vs. time
for a type of content", to judge speed work on videos and cuts by what was on screen). The speed sensors
(lib/sense.md) time the code; these watch the picture. `pictures.on()`, `off()` and `isOn` are the switch; `tracer()`
follows one stage's run of pictures and leaves readings in the speed sensors' table.

- **Used by:** `lib/shotstage.ts` (the timeline's preview: hands over a 16 × 9 px copy of every drawing),
  `screens/SensorSettings.svelte` (the switch). **Tests:** `tests/unit/pictures.test.ts` (the tracer on made-up
  runs), `tests/e2e/pictures.spec.ts` (a clip with a planted freeze and black stretch, a cut, the switch).

Readings, each with `kind` (photo, video, reversed, collage) and, for a clip, `speed` (its edit's). In a collage each
video is also followed on its own, its readings carrying `part` (its place in the row, from 1):
- "picture: frozen": a picture that should move (its video is playing) was the very same, cell for cell, for `ms`
  (250 or more).
- "picture: black": every cell was black (the stage's ground or darker) for `ms`, with a shot on show.
- "picture: cut": `ms` from a shot being due until the pixels changed; `stale: true` when nothing changed in a
  second. Beside "preview: cut" (when the code showed it), this is when the picture did.
- "picture: stand" (PB-18): a video coming on show, from its first picture until its next new one: `after` "cut"
  (timed from the cut's own picture, to the frame) or "play" (timed from when it began to move, good to 0.1 s). Every
  start gives one, short or long: the stand after a cut sat at 180 to 260 ms, just under FROZEN, so it never showed
  as frozen. The clip's own frame time is its floor (40 ms at 25 frames a second, 80 ms at 0.5×).
- "picture: pace": once a second while a picture moves: `ms` the longest time the picture stayed the very same,
  `frames` the drawings that were a new picture, `faint` those that changed by less than a new picture takes (quiet
  footage), `repeats` those that were the very same picture, `cost` the mean ms of the page's time a reading took and
  `lag` the mean ms from a drawing until the graphics card had finished it.

## Rules and pitfalls

- No library: pixelmatch, ssim.js and odiff (looked at 2026-12-10) compare two pictures file to file; ffmpeg's
  freezedetect and blackdetect need a recording of the screen. Here the pictures are already on the graphics card,
  and the work is one small drawing and 144 cells compared.
- Its own switch (Kiva's pick): a reading is one more small drawing and a fetch, a cost on every drawing. `cost` in
  "picture: pace" says how much. On only with the speed sensors (`isOn`), which `on()` turns on too.
- PB-17c: the cells are never read at once. Read at once, the page waits for the graphics card to finish the whole
  frame: 28 to 40 ms a drawing on a 4K clip and on a collage of four on Kiva's computer (3 ms elsewhere), and the
  page froze 101 times in a reading against 27 without the sensor. The stage asks for them into a pixel buffer
  behind a fence (WebGL 2) and fetches them a frame or two later; `lag` is how long the card took, which is the
  clue the wait used to give. So cells come late: `sample` takes the time of the drawing, a cut takes when it was
  asked for (cells drawn before that are still the picture before), and no time runs backwards after a later look.
  With more than four readings on their way a drawing goes unread. WebGL 1 reads at once, as before.
- PB-17d: not every drawing is read. Asked for late, a reading still cost 8 to 17 ms on a 4K clip and on the
  collages on Kiva's computer (0.5 to 1 ms on light shots, 0.7 ms in the test browser), and the page froze 65 times
  in a play against 20 without the sensor. `budget` gives readings a tenth of the page's time: after one that cost
  5 ms, 50 ms of drawings go unread. Two limits keep the readings true: never more than `SELDOM` (120 ms) apart,
  under half of `FROZEN`, so a moving picture read that seldom still never looks stuck; and every drawing is read
  for 300 ms after a cut, so "picture: cut" stays to the frame. `unread` in "picture: pace" counts the drawings
  left out: with any, `frames` is the new pictures among those read, not the video's own pace.
- Frozen is the very same picture, never "not much change": at first anything under the threshold counted as
  standing still, and quiet footage (wind in a forest, a slow glacier) read as frozen for seconds, in every run on
  two computers. A stuck video is drawn again from the same frame and comes back identical; footage never does.
- Numbers only, as every sensor: the cells are compared and dropped, never kept or put in a reading.
- Suspects, not verdicts: footage that truly stands still reads as frozen, a truly black shot as black, the same
  picture either side of a cut as stale. Exact counts need clips whose frames are numbered: `npm run speed:pictures` (tests/speedpictures/README.md).
- It reads what the app drew, not what the monitor showed. Not watched: a GIF (the browser's own `<img>` over the
  canvas), the preview with no WebGL, the Edit window, Preview and the tiles.
- "Should move" is asked of the page ten times a second (a video ending draws nothing), so a freeze's length is
  good to 0.1 s; a freeze is a reading once it ends, by a change or by the video stopping.
- A new picture is one cell's colour moving by 3 of 255 or more since the last new one (an encoder's noise, averaged
  over a cell, stays under 1); slow changes add up to one.
- A collage's parts are numbered by their place-holders' place in the layer, never by the order the stage got them
  (videos come ready in any order). The small picture's rows come top first. pictures.spec.ts's collage holds both.
- A cut still waiting when the next one comes (a dragged playhead) is dropped without a reading.

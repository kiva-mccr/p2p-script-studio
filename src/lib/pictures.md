# `src/lib/pictures.ts`

The picture sensors (PB-17; Kiva, 2026-12-10: "sensors that check if unexpected behavior happens on a pixel vs. time
for a type of content", to judge speed work on videos and cuts by what was on screen). The speed sensors
(lib/sense.md) time the code; these watch the picture. `pictures.on()`, `off()` and `isOn` are the switch; `tracer()`
follows one stage's run of pictures and leaves readings in the speed sensors' table.

- **Used by:** `lib/shotstage.ts` (the timeline's preview: hands over a 16 × 9 px copy of every drawing),
  `screens/SensorSettings.svelte` (the switch). **Tests:** `tests/unit/pictures.test.ts` (the tracer on made-up
  runs), `tests/e2e/pictures.spec.ts` (a clip with a planted freeze and black stretch, a cut, the switch).

Readings, each with `kind` (photo, video, reversed, collage) and, for a clip, `speed` (its edit's):
- "picture: frozen": a picture that should move (its video is playing) stood still for `ms` (250 or more).
- "picture: black": every cell was black (the stage's ground or darker) for `ms`, with a shot on show.
- "picture: cut": `ms` from a shot being due until the pixels changed; `stale: true` when nothing changed in a
  second. Beside "preview: cut" (when the code showed it), this is when the picture did.
- "picture: pace": once a second while a picture moves: `ms` the longest time between two changes, `frames` the
  drawings that changed the picture, `repeats` those that didn't, `cost` the mean ms a pixel reading took.

## Rules and pitfalls

- No library: pixelmatch, ssim.js and odiff (looked at 2026-12-10) compare two pictures file to file; ffmpeg's
  freezedetect and blackdetect need a recording of the screen. Here the pictures are already on the graphics card,
  and the work is one small drawing and 144 cells compared.
- Its own switch (Kiva's pick): reading pixels back makes the graphics card finish its work first, a cost on every
  drawing, so timings taken with it on run a little slow. `cost` in "picture: pace" says how much. On only with the
  speed sensors (`isOn`), which `on()` turns on too.
- Numbers only, as every sensor: the cells are compared and dropped, never kept or put in a reading.
- Suspects, not verdicts: footage that truly stands still reads as frozen, a truly black shot as black, the same
  picture either side of a cut as stale. Exact counts need clips whose frames are numbered: `npm run speed:pictures` (tests/speedpictures/README.md).
- It reads what the app drew, not what the monitor showed. Not watched: a GIF (the browser's own `<img>` over the
  canvas), the preview with no WebGL, the Edit window, Preview and the tiles.
- "Should move" is asked of the page ten times a second (a video ending draws nothing), so a freeze's length is
  good to 0.1 s; a freeze is a reading once it ends, by a change or by the video stopping.
- A change is one cell's colour moving by 3 of 255 or more: an encoder's noise, averaged over a cell, stays under 1.
- A cut still waiting when the next one comes (a dragged playhead) is dropped without a reading.

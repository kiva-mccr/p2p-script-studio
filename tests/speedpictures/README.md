# tests/speedpictures: the numbered-clip run (PB-17b)

`npm run speed:pictures` plays made-up clips whose every frame carries its own number in its pixels through each
type of content and cut in the timeline's preview, records the screen while they play (Chromium's screencast), and
reads the numbers back. About 4 minutes here. The table goes to `speed-pictures/summary.md` (and the console), every
screen frame's reading to `speed-pictures/<case>.json`.

Cases: a video as it is, at 2× and at 0.5×, reversed, reversed at 2×, a cut between two reversed clips, a collage of
two, two clips sharing a row, and cuts from a video to a video, a photo to a video, a video to a photo.

Columns: screen frames recorded; clip frames shown, of those the screen had room for; skipped; out of order; how
long each clip stood on its first frame before it moved; the most clip frames passed over in one step; the longest
any later frame stayed; black and unreadable screen frames; what the screen showed between two shots.

Not on a PR and not in `npm run e2e` (its own config, `playwright.speedpictures.config.ts`): it measures, it guards
nothing (Kiva's pick, 2026-12-10). Run it before and after a change to playback and compare the two tables. The
picture sensors in the app (src/lib/pictures.md) are the other half: real footage on a real computer, but suspects
only; here the counts are exact, but only in the test browser.

## Rules and pitfalls
- A frame is eight columns (seven bits of its number, then one that makes the count of white columns even) over a
  band of the clip's colour (red: clip a, blue: clip b). A blend of two frames fails the even count: "unreadable".
- The screen is read, not the app: nothing in the app is asked what it drew. `numbered.ts` reads the recording in a
  page of its own and judges the run (`judge`, held by tests/unit/numbered.test.ts).
- Readings count from the press on Play (the screencast's times and `Date.now()` are one clock).
- A clip's run ends at its last frame: after it the clip holds, and when the script ends the player goes back to the
  start, neither of which is playback.
- The photo is read as "a photo" a quarter of the way across: tests/e2e's `bmp` changes colour in the middle.
- No library: reading eight pixels a frame needs none (the ones looked at are in src/lib/pictures.md).
- First reading (2026-12-10, the test browser, no graphics card): every forward clip stood on its first frame for
  250 to 320 ms, then passed over 3 or 4 frames to catch up, at Play and at every cut; reversed, about 200 ms. At 2×
  only every other frame was shown. Nothing black, nothing out of order, cuts clean or one blended frame.
- After PB-18 (2026-12-11; a frame asked for in each video's `play` event, lib/shotstage.md): every forward clip
  stood 17 to 94 ms on its first frame, and passed over at most 1 frame (none as it is, at 0.5×, in a collage). 2×
  still shows every other frame. Reversed is unchanged (about 210 ms: its frames are decoded on the first play,
  PB-25).
- After PB-25 (2026-12-11; a reversed clip's backwards decoding started while paused, MediaPlayer.md's `warm`):
  reversed stood 17 to 63 ms (150 to 256 before), no frames passed over (5 to 8 before). New case
  `cut-reversed-reversed`: a cut from one reversed clip to another.

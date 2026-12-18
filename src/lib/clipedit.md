# `src/lib/clipedit.ts`

A video's edit (AS-5, mock-up agreed by the user): cut, speed, mute, reverse and crop (a rectangle, or four corners
flattened), kept on its Files line in script.md: `- assets/drone.mp4 (edit: 0:03 to 0:12.5, 2×, muted, reversed,
crop 15% 9% 72% 82%)` (or `flatten x y x y x y x y`, corners from the top left, clockwise). Reads and writes that part
(`readEdit`, `withEdit`, `editIn`), the edited length (`editedLength`), which of the file's moments shows when
(`sourceTime`), the tile's badges, and the crop's maths: sizes, the square-to-quad map and the CSS transform.

- **Used by:** `screens/FilesCell.svelte`, `EditClip.svelte`, `MediaPlayer.svelte`, `Preview.svelte`, `lib/previewhost.svelte.ts`,
  `lib/timeline.ts` (`editedClip`), `lib/editxml.ts`, `lib/editmedia.ts`, `lib/video.ts`, `lib/warp.ts`, `lib/copyedit.ts`.
  **Tests:** `tests/unit/clipedit.test.ts`, `tests/e2e/clipedit.spec.ts`.

## Rules and pitfalls

- Speeds (Kiva, 2026-12-14: "uncap the speed", was 0.25×–4×): `SPEEDS` (0.05× to 1000×) are only guards, never 0 or
  less; a line's speed past them is read as the nearest. Written by `roundSpeed`: two places, two figures under 0.1×.
  The script's own playback speed (lib/speed.svelte.ts) stays 0.25× to 4×.

- Fit the row (AS-20): `fit row` stands in place of a speed. Its speed depends on the clip's turn in the row, which
  only the timeline knows, so `slot` carries it in (`inSlot`, never written) and `speedOf(e, raw)` is the speed it
  plays at; nothing reads `e.speed` to play or time a clip. Without a turn (a tile before the row's length is known)
  it plays at `speed`, 1. A new place that plays or exports a clip hands in its turn, as `editxml` does from the shot.

- The file itself is never changed: everything that shows, times or exports a video asks `editIn(row.files, path)`.
  A new place that plays or exports a row's video must too.
- The part goes right after the file, before a credit (AP-8) and ` (timeline)` (SB-1); `readFileRef` strips it, so
  every reader of a Files line sees the bare path. A plain edit (nothing changed) writes no brackets.
- Where the part sits on the line, and taking it off, is `lib/fileline.ts` (`setFileOption`); this file only reads
  and writes what is inside the brackets.
- No commas inside a part: parts are split on commas, so `flatten` lists its eight numbers with spaces.
- A part the app doesn't understand is dropped when the edit is next saved from the window (unlike the Timeline line).
- Plain TypeScript, no runes: e2e specs import `timeline.ts`, which imports this.
- Copies of the app from before AS-5 read an edited line as a path with the brackets in it, so they show the file as
  missing until updated.
- A picture's edit (AS-6) is a turn (`turn`, quarter turns right) and a crop, the crop placed on the picture as
  turned. `sourceCrop` gives the crop on the file's own picture with the turn taken in (its corners moved round, a
  flattened crop), so anything that already draws a crop draws a turn with it; `turnCrop` keeps a crop on the same part
  of the picture when the window turns it. A turned crop's top left is another of the file's corners: compare as a set.
- `repeats` (AS-21): a video shorter than its turn goes round its cut again till the turn ends. Only the players and
  exports look at it, each through `looped(e, raw, t)` before `sourceTime` (MediaPlayer, lib/video.ts; the Resolve /
  Premiere export places the clip again, `rounds` in lib/editxml.ts); `editedLength` stays one round, so the row's
  length, the bars and a placeholder's length never grow from it. `sourceTime` itself never wraps: the last frame is
  still the last frame (holds, stills). A cut under `MIN_LOOP` never repeats. Fit the row clears it (nothing to fill).
- Step 4: `fit turn` (`fitTurn`) fits a clip on top to its turn in its place; `insetsOf` gives that turn's length.
- A Gaussian splat's edit (GS-1) is its camera's `view` (lib/splatview.md): `view turn 34° tilt 18° away 5.2 at 0 1 0`,
  one part with no commas. Nothing else in an edit applies to a splat; `badges` shows none for it (its tile says 3D).
- GS-2: a splat's move is `end`, written `moving to turn …` after `view` and only with it. `inSlot` hands a splat
  with a move its turn's seconds too (`slot`): the preview glides over them.
- GS-4: `upright x 180°` is its own part, after the views; read into both views (`readEdit`), written from the start's.
  A bad one (not quarter turns) is left out.

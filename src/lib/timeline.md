# `src/lib/timeline.ts`

The storyboard timeline (SB-1, mock-up 63): reads and writes a row's `Timeline:` line (`readChoices`,
`writeChoices`, `changeChoices`), lists a row's pictures (`pictureFiles`, `picks`), and lays the script out in time
(`layout`): rows, then the hold or placeholder after each, and the sections' spans. `shots` splits a sequence's
time between its pictures, on the cut words when the take's word timings are known (`cutTimes`), else equally.

`fitZoom` (issue #243) picks the zoom the timeline opens at: the least, doubling from 1× to `ZOOM_MAX` (64×), that
gives the median row `readable` (120) pixels, and shows no more than the first 12 rows (Kiva, 2026-12-10, AR-10d: the
rows a long script opens with).

A clip longer than its row (SB-20): `layout` takes each video's length (`clip`, from lib/cliplength.svelte.ts). A row's
last picture that is a video outlasting the row runs on (its shot is longer than the row, and the blocks it covers carry
`covered`), or the row waits for it (a hold with `clip`, id `wait:<row id>`), or stops (`clip runs` / `clip waits` in
the line; stopping is the default and never written, SB-29: before it running on was, so an older copy of the app
reads a row with no clip choice as running on, docs/known-gaps.md). `overrun` is by how much. `clipBars` (SB-21) says how each such
clip is drawn on its own tile (screens/ClipBar.svelte), from `layout`'s blocks.
`clipEnds` (SB-27) lists the opposite: each video in a row (not a collage) shorter than its turn, where it ends,
drawn by screens/ClipEnd.svelte. One under an earlier row's clip running on is left out: its picture doesn't show.

A clip fitted to its row (AS-20, lib/clipedit.md): `editedClip`, `clipBars` and `clipEnds` take the clip's turn
(`slot`, its shot's seconds) so its speed can be worked out; `turnOf` reads a picture's turn from a laid-out block,
`turnsIn` from a row and its length (Write's Edit window, before any layout). The turn is the shot as laid out, so a
clip fitted past the guards (`SPEEDS.max`, 1000×) is handed its longer shot and still plays at the most. A video shown twice in one row is handed its
first turn by `turnOf` / `turnsIn` (the exports use each shot's own); rare, left so.

Stitches (SW-1a): an inset's `stitch` is read and written with its part (lib/stitch.ts words), a row block carries the
words it says (`said`), and `insetsOf` hands stitched clips to lib/stitched.ts to be timed (`held`, `beyond`).

The video's shape (SB-3) is the front matter's `shape: upright`, else wide (`shapeOf`, `withShape`).

- **Used by:** `screens/Timeline.svelte`, `screens/TimelineTracks.svelte`, `TimelineStrip.svelte`, `lib/playhead.svelte.ts`, `lib/timelinescroll.svelte.ts`, `lib/previewhost.svelte.ts`, `screens/TimelinePanel.svelte` (with `secs`, a length as "2.5 s"), `screens/Write.svelte`, `lib/exportsession.svelte.ts`, `screens/ExportVideo.svelte`, `lib/merge.ts` (shape). **Tests:** `tests/unit/timeline.test.ts`.

## Rules and pitfalls

- `pictureFiles` lists a path listed twice once, at its first line (KP-90): every picture is named by its path (places,
  the Timeline line, the preview's layers), so a second copy threw Svelte's each_key_duplicate and Write went blank.
- AS-29b layers: the places' stacking order is the front matter's `layers: [...]`, front first (`readLayers`, `withLayers`, `placeFrom`). Everything that stacks places goes through `placeOrder(insets, layers)` (lib/onscreen.ts `insetsAt`, lib/editxml.ts, lib/insetstack.ts): a new place that stacks them passes the script's layers, or the preview, the MP4 and the XML disagree. A place not listed goes in front of the listed ones; with no line, first used is at the back (as before).
- `layout` keeps each row's own part (its choices, pictures and shots) with the row (CR-3, `lib/rowmemo.ts`, `placed`)
  and only adds the rows up; it copies the shots it hands out, since it lengthens the last one. Something new a row's
  part reads goes in `placed`'s list. The default `words` is one function (`estimated`), not one made per call.
- The line holds only what differs from the default; `writeChoices` of the default is '' (no line at all).
- Parts it doesn't understand are kept in `rest` and written back, so a later feature's parts survive older apps.
- SB-20: only a sequence's last picture (or a row's one picture) runs on, never a collage's; a row wholly covered by an
  earlier clip doesn't start its own. A clip still running when the script ends plays out as a wait at the end. A video
  whose length isn't known (not read yet, or one the browser can't decode) stops at the row's end, as before SB-20.
  Every caller of `layout` passes `clipSeconds`, or the timeline, Play and the exports would disagree.
- SB-30 (the user's design, 2026-12-14): a row's length set by hand is `lasts 4 s` in its line (`readChoices`'s
  `lasts`, written before the parts it doesn't understand); it wins over the take, read time or silent length
  (lib/voice.md, `rowLength`). The script's silent row length is `silent rows: 4 s` in the front matter (`stillOf`,
  `withStill`; 3 s, `STILL`, is the default and never written). `paceWarning` words what a length set by hand does
  to a take or a read time; `pace` snaps a length (half seconds for a drag, tenths typed, 0.5 s to 600 s).
- A row with no take and no dialogue (SB-22) lasts `placeholderLength`: On screen words read at `READ_WPM` (200, at
  least the silent length, `STILL` 3 s unless set), a picture the silent length, a video (a sequence's last picture) its own length once read (3 s until then);
  the longest. A row with nothing to show (no words, no picture shown) is 0 s and left out, as before. It comes
  through `rowLength`, so the video export's "leave out rows with no take" still drops these rows. Subtitles skip them.
- Lengths come from one place, `rowLength` (`lib/voice.svelte.ts`), shared by the timeline, Play the script and the
  Resolve / Premiere export (EX-19), so the playhead and the exported timeline never drift.
- Word timings (SB-8): heard in the take when it has been (`heardWords`, from the take's `words`, through
  `rowLength`'s `words`), else estimated (`estimateWords`: by letters, over the row's length). `heardWords` matches
  the dialogue's words to the heard ones in order (longest common run, `matchHeard`, by jsdiff's `diffArrays` since SM-2: same picks, a fraction of the memory
  of the n × m table it replaced; a word with no letters or digits matches nothing), takes off the crop's `from`, keeps times in
  order and inside the take, and spreads unheard words (numbers said as words, mishearings) by letters between the
  heard ones. Null when no word matches, and the estimate is used.
- Wide is the default and is never written: `withShape(…, 'wide')` removes the line (a front matter left empty is
  `null`, so no empty `---` block is written).
- A cut word is matched by `plain` (lower case, letters and digits only), the first match after the previous cut.
  A cut can be a few words: the first is where it falls, the rest only tell a repeated word apart. `cutWords` adds
  words after it until the first match is the one picked (a word of only marks, "—", is skipped and cuts on the
  next word). `cutTimes` goes through `cutPositions`, so the timeline, the preview and the exports always agree.
- A video's length here is its edited length (AS-5): `editedClip(row, path, clip)` applies the row's edit to the
  file's length; `clipBars` takes a `clip(path, rowId)` for the same reason.
- `coveredAt(b, t)`: the clip covering block `b` at `t`. A block covered wholly stays covered at `t` = its length too:
  the playing clock stops there for a frame or two before the next block starts, and the preview once showed the
  covered row's own picture then, and made it ready as the next shot, so the running clip's layer went and came back
  late (Kiva, 2026-12-10; read in the speed sensors as a "preview: cut" ~20 ms before "play: row gap").
- AS-12: `same place <path>` (one part per picture) puts a picture in the place of the one before it in Files
  (`placesOf`, `rowPlaces`); a path first in the row, or not in it, shares nothing and is kept as typed.
  KP-14: places are counted over the shown pictures only, so a picture named in `same` joins the shown one before it,
  past any left out. (Counting every picture first left the panel's + dead across a left-out picture, and a move then
  dropped that link.) A left-out picture keeps its own mark and takes it up again when shown.
  So leaving a picture out (the panel's `toggle`) first unmarks the one after it if it shared its place, so the
  others' places stay as they were; a script saved before KP-14 with that shape reads one place fewer. A row's block carries
  `places` (each place's turns, `placeShots`) when it is a collage; `shots` and `picks` stay every picture, as before.
  A collage is two places or more: every picture linked into one place is a sequence (cuts, a clip running on and
  all). Cuts go to the one place with turns (`cutPlace`); with two such places each shares the time equally. Anything
  that draws or counts a collage goes by `places`, never `picks.length`.
- AS-22: an inset clip is an `inset` part of the row it starts in (`readChoices`'s `insets`, `writeInset`), its file one of the row's Files lines that `picks` then leaves out (as `without` does). `insetsOf` lays the track out from the row blocks (not inside `layout`, so the row memo is as it was); `placeInset` and `dropInset` (now in lib/insetedit.ts) give each row's Files and Timeline line after a move, an add or a removal: a move to another row takes the Files line with it. Tests: `tests/unit/inset.test.ts`.
- AS-22 review: a path with a comma or quote is written quoted (`inset "a, b.mp4"`): the line splits on commas outside quotes. `placeInset` refuses a file the row already shows as a picture (its Files line is the row's, and `dropInset` would take it).
- Insets wait for a run-on (Kiva, 2026-12-14): `insetsOf` and `placeInset` count `from` from where the run-on covering the row ends (`waitFor`, the row block's `covered`), unless `over` (` over run-on`). Placed inside the covered part, `from` clamps to 0. `snapTo` is the inset lane's snapping.
- AS-25 (Kiva, 2026-12-16: "common patterns but also custom placement"): an inset's place is its corner and size, or a box set by hand (`box`, whole percents: `at 12% 8% size 30%`, read through `freeBox`, which keeps it inside the frame; a corner and size are not written beside it). `placeKey` names a place: clips in the same place take turns (the later shows), clips in different places show together, stacked in `placeOrder` (the order each place is first used). An app from before AS-25 keeps an `at …` inset as a part it doesn't understand, and shows its file as one of the row's pictures.
- AS-27 (unification step 1): an inset's ` stops` cuts it at its row's block's end inside `insetsOf`, so the preview, the MP4 and the XML (all fed by `insetsOf`) agree; `past` keeps how far its own length reaches past the row, for the panel's choice. Running on stays the inset's default (unwritten), stopping the row clip's (SB-29).
- AS-27 review: `stops` never cuts a clip starting at or after its row's end (it would vanish: it runs on instead); `cut` is what `stops` took off, and a fitted clip's slot is `seconds + cut` (lib/onscreen.ts, lib/editxml.ts), so stopping drops its end rather than speeding it up. A trim (TimelineTracks `trimInset`) clears `stops`.
- AS-28 (unification step 2): cuts at a time, `at` in Choices (unset when none, so older readers' goldens hold), written among the words (`cuts at "leaf" 2.5 s`). `turns` takes every cut, word or time, in time order; a time cut needs no word timings. `moveCut` turns a dragged line into a time cut (a word cut there is taken off). The word clicks (TimelinePanel `toggleCut`) count time cuts against the room, dropping the latest first.
- AS-28 review: `turns` keeps two cuts at one moment (no Set: the second gives the next picture its share, as before). `cutLines` says which cut drew each line (a time, the word cut of that rank, an equal share): the panel numbers word cuts by it, and `moveCut` keeps equal shares before a dragged line as times so the cut lands on its own picture. It assumes every word cut was found; one missing from the take's words can make a drag take off a later word cut.
- AS-30e: `readChoices` also reads `place …` parts (lib/placewords.ts, `addPlace`); `changeChoices` writes the whole row in them (`writeRow`, it needs the row for its Files), `writeChoices` alone keeps the old words. Pieces the new words can't say (mixed word and time cuts, a `same` or box no listed place holds) stay in the old words, so nothing is lost.
- `pictureFiles` includes Gaussian splats (GS-1): a row shows one as a picture (its view), timed as a picture.

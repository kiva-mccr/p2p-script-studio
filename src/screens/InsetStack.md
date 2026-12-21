# `src/screens/InsetStack.svelte`

The inset clips on the timeline (AS-26, way A, Kiva's drawing 2026-12-16: "a main clip and then lil clips that can lie
on top depending on the inset place … if you hover over it [it] expands upwards so you can select and drag and edit").
It wraps the Pictures track (`children`: the tracks' blocks lane). Each clip is a thin strip on the tiles, from where it
starts for as long as it shows, its still at its left end: along the top of the tile (under the row number) for a
place high in the picture, along the bottom for one low, places in one band stepped 9 px apart (lib/insetstack.ts).
A click (or tap) on a strip picks it and opens the stack upward (AS-29, Kiva's pick B: never on pointing alone; a
closed strip's hover text names it, its length and place), as does focusing one with the keyboard: a spacer above
the track grows to a header (Add, × Close) and one 26 px line for each place in use (bottom line = first in
`placeOrder`), named at its left ("Top left · small", "Placed by hand"), and each strip rises to its line as a full
bar (still, name, length). There a clip is clicked to pick it (its panel is `InsetPanel.svelte`), dragged along its
line or onto another (lifted, following the pointer, a dashed box where it lands: its place becomes that line's),
and either end dragged to trim it; on a picked clip ← → move it a tenth of a second, Shift+← → trim it, Delete takes
it off. Add (`InsetAdd.svelte`, "Add a clip on top") sits in the header. A file dragged in from the computer opens the
stack and lands on the line under the pointer (`onDropFile`). Closed, a "Now" badge on the ruler beside the playhead's dot (drawn by TimelineTracks) holds a chip
for each clip on show there, front first (`showingAt`); a click picks it. The clip under the pointer is `pointed`:
the preview outlines its box (TimelinePreview.svelte, dashed when it isn't on show then).

- Its right-click menu (lib/acts.md) has Show its row, Back to its own length, and Remove (the same call as Delete).
AS-29b, lines as layers (Kiva 2026-12-16): the lines are the script's places in `layers` order (lib/timeline.ts
`readLayers`; lib/insetstack.ts `stackOf` with empty lines), the top line in front, "· front" after its name. A
line is picked up anywhere it holds no clip and dragged up or down (`lifting`: it follows the pointer, a dashed slot
shows where it lands, the others slide, its clips ride with it), or a press without a drag chooses it
(`pickedLine`, bindable: Timeline renames it when its place moves). The header shows the chosen line (the picked
clip's line first) with ↑ ↓ and, when empty, × to take it off ("+ Line placed by hand" went on Kiva's ask, 2026-12-17). Every change is `onLayers`, the whole order, front first. A clip's right-click menu has
"Its line further in front / back".

Its header is `StackHead.svelte`; the Now badge (`NowBadge.svelte`) is drawn by TimelineTracks beside the playhead's dot and picks or points through `pickNow` / `pointNow`; and the tiles are held still by the drawer growing upward (`lift`) and lib/keepat.ts.

- **Used by:** `screens/TimelineTracks.svelte`, which does every change (lib/timeline.ts `placeInset`, `changeInset`,
  `dropInset`): `onPlace` for a move, a move to another line and a left-end trim (start and length together). **Tests:** `tests/e2e/inset.spec.ts`; `tests/unit/inset.test.ts`, `tests/unit/insetstack.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- Stitches (SW-1b, Kiva 2026-12-17; drawn by StitchLayer.svelte, written by the tracks' `onStitch`): with the stack
  open, a click on an end (under 8 px of movement, Kiva 18:02Z) starts picking what it holds on to (`picking`,
  bindable, shared with the panel's buttons): a word or row edge spot, or another clip's end (its press is taken as
  the pick). Esc or a second click stops. A dragged end over a spot (`spotAt`, `elementsFromPoint`) locks onto it and
  is stitched there when let go; dragged anywhere else it lets go of its stitch (one Undo step) and stays where it was
  dropped. A double-click on a stitched end lets go. A video's end that keeps its speed stops at its own length
  (`lengthOf`); a whole clip moved stops before the script's end (Kiva 18:14Z), and a move to another time lets go of
  both stitches keeping its length, while a move to another line only keeps them.
- Open after a click on a strip or a Now chip (`shown`), while a clip of the stack is picked, while a strip has the
  keyboard's focus (`:focus-visible` only: a mouse click's focus doesn't count), while a clip is held, Add's menu or
  picker is up, or files are dragged over it. It closes, and unpicks, only when asked (Kiva's pick, 2026-12-16, after
  "they keep closing on me"): Esc (through lib/keys: a drag first, then the stack), × Close, a click on a row's tile
  (`.blk`, which picks that row) or a press outside the timeline's `<section>`. Never the timeline's own controls
  (playhead, ruler, zoom, View, Play, the scroll bar, the panel), a strip, the preview's boxes (`data-stack-keeps`), a
  menu or a window (`<dialog>`: Add's menu and Reuse a file are drawn on `<body>`). The pointer leaving does nothing:
  the quarter-second leave timer and Pin went (a close shrank the drawer under the click, so the click missed).
- A line's name is a tag held at the timeline's left edge as it scrolls, in front of the clips (Kiva's pick B,
  2026-12-17: "these should stay locked to the left of the timeline"); it takes no pointer, so a press on it reaches
  the clip or line under it. The clips must stay reachable, so the line's order is in the header and on the clip's
  menu, never only on its name. The room is `overflow: clip`, never hidden: hidden makes it a scroll box, and the
  names' and the header's `sticky` stuck to it instead of the tracks' scroll, so they scrolled away. Its ↑ ↓ were on the name first and
  were covered; a press on a button never lifts the line (pointer capture would take its click).
- A chosen line keeps the stack open like a picked clip (its place is dragged on the preview, outside the stack).
  Choosing a line unpicks the clip and the other way round: one thing is chosen at a time.
- A drag moves a clip only if the stack was open when it was pressed (`held.open`; holding a clip itself keeps it
  open, so `isOpen` can't tell): on a closed strip the press is a click (it opens and picks), however it slips.
- `pointed` is found by key from `insets` each time they change: the clips are made again on every change, and one
  taken off sends no pointerleave (fresh-eyes review, 2026-12-16).
- A drop takes only a picture or a video (as Add's chooser), only onto lines there are (a script's first clip on top
  comes from Add), and `dropping` goes when the page's file drag ends (`fileDrag.on`, lib/filedrag): a drag that
  ends elsewhere may never send the stack a dragleave, and it would stay open.
- The keys keep to the line too: Shift+→ stops at the next clip, ← → into another clip do nothing. Not checked for
  overlaps: "Back to its own length", Add at the playhead, a dropped video (its landing box is a picture's 3 s).
- No overlaps in a line (`fitIn`, `trimRoom`, lib/insetstack.ts): a moved clip snaps first, then slides to the nearest
  gap of the line under the pointer (no blue line then); no gap long enough and the line turns red, the landing box
  goes, and letting go changes nothing. A clip may start no later than half a second before the script's end (as the
  tracks keep it) and run past it.
  A trimmed end stops at the next clip in its line (`end`, the script's end, for the right end). `placeInset` rounds a
  start to a tenth from its row's start, so two clips may touch by under 0.05 s; the later one shows, as before.
- A left-end trim moves the start and keeps the end: `for` becomes the length shown and `stops` goes (as a right
  trim). A video still plays from its own start (its Edit window's cut is not changed).
- At rest only the strips take clicks (the layer has no box), so a click on a tile still picks its row. The tracks
  hide a tile's hover text while the stack is open (`open`), or it would cover the lines and catch the pointer.
- The room grows above the tiles, at once (no animation). Its height is `lift`, bound up through the tracks to
  Timeline.svelte, whose drawer grows upward by as much (Kiva's "Steady drawer", 2026-12-16), so the tiles stay put.
  Where the drawer can't (it rests at a short page's end), `keepAt` (lib/keepat.ts), started from an `$effect.pre`
  when the room's height changes (open, close, a line more or less; never on the first run while the tracks are
  being made), scrolls the nearest scrolling box (else the page) back. The picked clip's panel may sit below the
  drawer's fold: tests scroll to it, then let it settle before measuring.
- Strips animate `top` and `height` over 0.18 s; `prefers-reduced-motion` turns it off.
- Snapping (Kiva's pick A, 2026-12-14): a moved clip's start or end, or a trimmed end (either), lands on one of `snaps` (row
  starts, run-on ends, the script's end, the playhead: the tracks') or another inset's start or end within 8 px
  (`snapTo`, lib/timeline.ts); Alt held drags freely. `land` is where it would land, used for drawing and letting go
  alike, and its blue line (`data-snapped`) shows on the held clip's line. Arrow keys never snap.
- A clip's key is `<row id>/<n>` (its row and its place in the row's line): moving it to another row gives it a new
  key, which the tracks pick again (it goes last in its new row).
- Add (`InsetAdd`) stays on the page while the stack is closed, only hidden: its menu is drawn on `<body>` (Bits UI's
  portal), so reaching it leaves the stack, and a file picker it opened hands the file back to its input after the
  stack may have closed. Its `busy` (menu or picker up) keeps the stack open meanwhile (fresh-eyes review, 2026-12-16).
- Keyboard focus anywhere in the stack keeps it open (Add reached with Shift+Tab too). A strip taken off or moved to
  another row leaves the page without a focusout, so after each change of `insets` the focus is looked for again.
  Strips are keyed `<row id>/<n>`: deleting one hands its element, and the focus, to the next in its row.
- Read only (Review): the strips and the opening work (a tap opens it), nothing is picked or changed, no Add.
- A drag under 4 px is a click (pick or unpick); the move or trim is written once, on letting go (a right trim not
  snapped to a point is rounded to a tenth). A move is never snapped here: `placeInset` rounds it to a tenth from its row's
  start. The tracks keep it before the script's end: a clip starting past it would show for no time and leave no strip.
- The strips' sizes follow the Pictures track's 92 px height (`LANE`, TimelineTracks' `.lane.blocks`): change both.
- Step 5: snaps with the timeline's one rule (lib/snaps.md): `NEAR_PX`, Alt exact, a dashed blue guide.
- Use as (AS-31a, Kiva 2026-12-16, lib/swap.ts): a strip's right-click lists its "Use as: …" ways (`waysOf`, `onSwap`), the same list as its panel's Use as.
- TL-2b (Kiva's pick 2026-12-21, "Lines always there"): `always` (the tracks give it in Full and Big preview) keeps the
  room open whatever is picked: no Close in the header (StackHead says "Clips on top" instead), a script with no clips
  on top shows the header alone with Add (not in Review), and nothing is scrolled to hold the tiles (`keepAt`), nor on
  the way in or out of those layouts. Esc is the stack's only while something of its own is picked or held
  (`escapes`): the layer is made then, so it is newer than the layout's own Esc (back to the drawer); registered as it
  opened, the layout's Esc was the newer one and left the layout with the clip still picked. The big preview keeps
  its size: taking the room off it made it smaller than Full's on a 720 px window.

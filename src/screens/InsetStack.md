# `src/screens/InsetStack.svelte`

The inset clips on the timeline (AS-26, way A, Kiva's drawing 2026-12-16: "a main clip and then lil clips that can lie
on top depending on the inset place … if you hover over it [it] expands upwards so you can select and drag and edit").
It wraps the Pictures track (`children`: the tracks' blocks lane). Each clip is a thin strip on the tiles, from where it
starts for as long as it shows, its still at its left end: along the top of the tile (under the row number) for a
place high in the picture, along the bottom for one low, places in one band stepped 9 px apart (lib/insetstack.ts).
Pointing at a strip, focusing one with the keyboard, picking one or a tap on a closed one opens the stack upward:
a spacer above the track grows to one 26 px line for each place in use (bottom line = first in `placeOrder`), named at
its left ("Top left · small", "Placed by hand"), and each strip rises to its line as a full bar (still, name, length).
There a clip is handled as on AS-22's inset lane: click to pick it (its panel is `InsetPanel.svelte`), drag to move
it, drag its right end to trim it; on a picked clip ← → move it a tenth of a second, Shift+← → trim it, Delete takes
it off. Add (`InsetAdd.svelte`, "Add a clip on top") sits in the open stack's top right corner.

- Its right-click menu (lib/acts.md) has Show its row, Back to its own length, and Remove (the same call as Delete).
- **Used by:** `screens/TimelineTracks.svelte`, which does every change (lib/timeline.ts `placeInset`, `changeInset`,
  `dropInset`). **Tests:** `tests/e2e/inset.spec.ts`; `tests/unit/inset.test.ts`, `tests/unit/insetstack.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- Open while the pointer is over the stack (the lines or the Pictures track) after coming onto a strip, while a strip
  has the keyboard's focus (`:focus-visible` only: a mouse click's focus doesn't count), while a clip is held or
  picked. Leaving starts a quarter-second timer (`CLOSE_MS`): the way up from a strip's rest place to its line crosses
  the tile, never outside the stack, so it never closes on the way (no flicker loop). Only entering a strip opens it:
  pointing at a tile alone does not.
- At rest only the strips take clicks (the layer has no box), so a click on a tile still picks its row. The tracks
  hide a tile's hover text while the stack is open (`open`), or it would cover the lines and catch the pointer.
- The room grows above the tiles. The drawer is anchored to the screen's foot, so it grows upward; but where it is at
  its full height its body scrolls, and growing content above the tiles would push them down under the pointer. So
  when `open` changes, the tiles' top is measured (in `$effect.pre`, never on the first run while the tracks are
  being made) and, a frame at a time while it animates, the nearest scrolling box (else the page) is moved by as much
  as they moved. With the stack open the picked clip's panel sits further down the drawer: tests scroll to it.
- Strips animate `top` and `height` over 0.18 s; `prefers-reduced-motion` turns it off.
- Snapping (Kiva's pick A, 2026-12-14): a moved clip's start or end, or a trimmed end, lands on one of `snaps` (row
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
- A drag under 4 px is a click (pick or unpick); the move or trim is written once, on letting go (a trim not snapped
  to a point is rounded to a tenth). A move is never snapped here: `placeInset` rounds it to a tenth from its row's
  start. The tracks keep it before the script's end: a clip starting past it would show for no time and leave no strip.
- The strips' sizes follow the Pictures track's 92 px height (`LANE`, TimelineTracks' `.lane.blocks`): change both.

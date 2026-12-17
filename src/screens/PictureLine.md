# `src/screens/PictureLine.svelte`

A row's pictures as one line in the timeline panel (AS-31b, Kiva's go 2026-12-16 22:50Z, look B "grouped by place" on
the mock-up https://claude.ai/artifact/CEYc4XzQaMAtni8PCqsqf4). It replaced the panel's file chips (✓ / ○ each, Use as
for every picture) and the collage's order line (PlaceLine, AS-12): Kiva called the 18-line Use as "in no way usable".
Each place is a box in its colour, "Place 2 · 3 in turn" (a sequence is one box, "In turn"); a chip is a picture's
small picture, its number in the place's colour, its name, and the colour under it. Pictures left out of the
timeline follow the boxes, faded, then "Drop here: own place" and Add (the panel's `add` snippet: Choose a file… or Reuse a file…, #846). Last, after a divider (a line with the layers
mark), Clips on top (AS-31c, Kiva's pick "at the end", 21:39Z): the row's clips on top as one more box, dashed.

- **Used by:** `screens/TimelinePanel.svelte`. **Tests:** `tests/e2e/timeline.spec.ts`, `tests/e2e/collage.spec.ts`,
  `tests/e2e/swap.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It keeps nothing but what is carried over what: the picked picture (`pick`) and the place lit (`lit`) are bound up,
  every change goes out through its callbacks (TimelinePanel writes the row: Files and the Timeline line).
- The chain inside a box splits it there (`onSplit` of the picture after it); the grey chain between boxes joins the
  next place to this one (`onJoin` of its first picture). Their labels are the old line's ("Pictures 2 and 3 share a
  place: give each its own", "Play picture 3 after picture 2, in the same place"): timeline.spec finds them.
- The chain is `IconButton`, styled through `:global(.chain)`, its box held 28 × 28. Never the class `link` on it or
  on anything here: app.css gives `.link` a 44 px min-height (AS-12b).
- Carrying is Lift's (Lift.md): a chip is a `Draggable` and a `Droppable` (onto it: `movePicture`, the order); a box
  (`place:N`) and the own-place zone (`own`) are Droppables with `collisionPriority` 1 (Low), so a chip under the
  pointer wins over the box it sits in. Into a box or onto own place goes through lib/swap.ts (`onInto`, `onOwn`); a picture already alone in its
  place dropped on own place does nothing (a swap there would leave an empty place and lose its box).
- A place never splits across lines: each box (with the join after it) is one flex item whose chips wrap inside it.
  The divider stays with Clips on top (one unit). Each line after the first starts with ↳ (Kiva 21:42Z: no end mark),
  at the real tops of the units (`data-unit`, lib/linewrap.ts), in a gutter that shows only once the line wraps.
- AS-31c carrying: a picture into Clips on top goes on top (`onTop`, its turn); a place's name (its tag, a grip) goes
  whole (each in its turn); a clip on top carried into a place's box, onto one of its pictures, or onto own place
  comes back (`onBack`). All are lib/swap.ts swaps, one undo step each; the row stays picked (`stay`), so the line
  stays in view. A clip on top's click opens its own panel (InsetPanel: Where, Size, Timing), as its strip's does,
  only for a clip the timeline shows (one starting past the script's end has no panel: the row stays picked).
- A clip on top that Use as wouldn't move (no Files line of its own, or its file used by another clip on top) is
  refused by `swapped` itself: carried out, it stays (fresh-eyes review: it vanished from the row).
- After a carry the line can wrap or unwrap, which adds or takes away the gutter: a test waits for the chip it
  presses to stand still first.
- ← → move a focused chip one along the line; the focus goes with it.
- The file names are the script's: `data-hide` (Feedback's Cover).
- AS-36 (issue #849, Kiva's pick "Move between others", 2026-12-17; mock-up
  https://claude.ai/artifact/Az3iLjWM1s8MByc5iBuZVZ): in a collage (`many`) a place's name carried onto another place
  (its box or a picture in it) moves the whole place there (`onPlace`, lib/collage.ts `movePlace`); the places between
  shift along. While it is carried, the place under it shows an accent line on the side it goes in at (`before`,
  `after`: `moving` is the place carried, set from Lift's `onStart`). A spot on screen stays its number's (TimelinePanel's
  `handOn`), so the moved place shows in its new number's spot.

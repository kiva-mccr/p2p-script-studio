# tabplace.ts

Each tab of a script (Write, Review, History, Assets) keeps where you were scrolled in it (UX-3). `Editor` notes every
window scroll for the tab shown and calls `go` when the tab changes: the tab's place, or its top the first time.

## Rules and pitfalls
- The place is the row in the middle of the window and where its top was, as well as the scroll position (CR-4):
  far rows only guess their height (lib/rowwindow.md), so a pixel position alone lands on another row. No row there (a
  section heading, the top): the pixel position. The row's top is measured on the row itself (`first`: the outermost drawn
  element with its `data-row`, so not Write's, put aside), both when noted and when gone back to: Review's cells carry `data-row` too, and measuring the cell under
  the point but going back to the row landed 20 px off (seen once RM-2 moved Review's rows).
- A tab comes back taller for a moment and settles a few hundred ms later; one `scrollTo` landed 250 px off. `go` holds
  the place each frame until the page's height has been still for 10 frames (2 s at most).
- While holding, scrolls aren't noted (they are the app's own), and any wheel, touch, key or press lets go at once.
  So does a scroll while the height stands still (a settling page only moves when its height changes): the review
  test scrolls with `scrollTo`, which the hold pulled back.
- A jump by the app right after switching (a card, a flag, the Assets tab's row) must call `stop()` first, or the held
  place pulls the page back from the row.

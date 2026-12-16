# `src/screens/CollagePlaces.svelte`

A collage's places in the timeline panel (clip unification step 3, Kiva's go 2026-12-16, mock-up
https://claude.ai/artifact/GTU9yViQ2HuSj6VVpgZ1GY, panel arrangement B): three fixed columns. Where: the place picked
(numbered tabs in its colour, its pictures' names), its spot card (the frame in small with every place's box,
numbered and coloured, the picked one yellow; a click on another swaps their pictures) and its position (H, V %).
Size: S M L Full (a quarter, a third, half, the whole width) with a marker showing where the size sits, and a number.
Arrange: the ready-made layouts, the folder's saved ones (dashed, × to delete), + Save layout, then the pictures' line.

- **Used by:** `screens/TimelinePanel.svelte` (a collage of two places or more). **Tests:** `tests/e2e/collage.spec.ts`,
  `tests/e2e/timeline.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It keeps nothing but the place picked and the place lit: every change goes out through its callbacks.
- The columns are fixed widths and the name and spot word fixed boxes with an ellipsis (Kiva 16:40Z), so nothing moves
  as names change. No small frame to drag here (Kiva 16:08Z): boxes are dragged on the big preview.
- A place's colour comes from `placeColour` (lib/collage.ts); pointing at a place anywhere (a tab, a spot, a chip in
  the line) lights it in all of them (`lit`, bound with PlaceLine).
- A size keeps the box's middle; H and V keep its size. Both go through `freeBox` (whole percents, inside the frame).
- A saved layout's right-click menu is its `acts` list (Use, Delete), as every thing's is.

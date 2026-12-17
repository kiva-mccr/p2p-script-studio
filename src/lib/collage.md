# `src/lib/collage.ts`

A collage's layout and order (Kiva, 2026-12-08): `collageBoxes` says where each picture goes (four in a 2×2 grid in
reading order, else side by side, or stacked in an upright frame); `orderPictures` puts picture lines of a row's
Files in a new order, which is how the panel reorders a collage. AS-12: a place can hold a few pictures that take turns
(`placesOf`, lib/timeline.ts); `swapPlaces` and `movePicture` change the places, `sharing` lists who shares one,
`sameAfter` gives the Timeline line's marks after a change (a left-out picture keeps its own, KP-14).

- **Used by:** `lib/editmedia.ts` (the collage PNG and the video export's frames), `lib/editxml.ts` (a track per
  picture), `screens/TimelinePanel.svelte` (the arrange box and the numbered line), `screens/PreviewShot.svelte` and `screens/Timeline.svelte`
  (the same layout in CSS). **Tests:** `tests/unit/collage.test.ts`, `tests/e2e/timeline.spec.ts`.

## Rules and pitfalls

- The order of a collage is the order of its row's Files (choice A on the mock-up): there is no order on the
  Timeline line. A swap therefore changes a sequence's order and Write's tiles too.
- AS-12: boxes are counted by place, never by picture (`b.places.length`): two pictures sharing a place take one box.
  `movePicture` keeps the places' sizes (the line is the order, the links stay where they are), so the pictures that
  share a place change: the panel writes Files and the Timeline line's `same place` parts together (`setPlaces`), one
  change, one Undo step. `orderPictures` moves only the pictures it is given, among the lines they had: one left out
  (`without`) stays.
- The CSS layouts (PreviewShot's `.grid`, the timeline block's `.grid`) must match `collageBoxes`: a new count or shape
  changes both.
- AS-22: `insetBox` is an inset clip's box (a quarter, a third or near half of the frame's width, 4 % in from its corner, the frame's own shape). The preview, the MP4 and the zip all place it by this.
- AS-25: `insetBox(corner, size, free)` hands back a box set by hand as it is (percents to fractions); every caller passes the clip's `box`.
- Step 3: `layoutsFor` gives the ready-made layouts for two or three places (the app's own first, wide or upright);
  `placeCells` each place's box (by hand, else the layout's, else the app's own); `placedBoxes` the boxes drawn, or
  undefined when no layout is named and none is set by hand, so a collage written before step 3 looks the same.
  A new layout goes in `layoutsFor` with a cell name for each place. The cells are in the frame's own shape (width %
  across, the same % down), like `insetBox`.
- `placeColour` is each place's colour (tokens.css `--place-1..3`, grey past three): use it wherever a place shows.
- The app's own cells are exactly `collageBoxes` (strips with `h`), and the preview draws every collage in these
  boxes too (no padding of its own any more), so the preview, the MP4 and a place set by hand all agree. A strip is
  set by hand or saved as `frameCell` (the frame-shaped box a picture shows in), so nothing jumps.
- Overlapping places (Full and corner, Overlapping, hand boxes): later places are in front everywhere; the preview's
  stage sorts its sprites by their place (lib/shotstage.ts), not the order they were decoded in.
- `movePlace` (AS-36): a whole place moved to another's index, the rest shifting; `swapPlaces` trades two.

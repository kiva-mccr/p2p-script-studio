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

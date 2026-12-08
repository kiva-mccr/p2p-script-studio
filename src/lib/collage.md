# `src/lib/collage.ts`

A collage's layout and order (Kiva, 2026-12-08): `collageBoxes` says where each picture goes (four in a 2×2 grid in
reading order, else side by side, or stacked in an upright frame); `swapPictures` swaps two picture lines of a row's
Files, which is how the panel's drag reorders a collage.

- **Used by:** `lib/editmedia.ts` (the collage PNG and the video export's frames), `lib/editxml.ts` (a track per
  picture), `screens/TimelinePanel.svelte` (the arrange box), `screens/PreviewShot.svelte` and `screens/Timeline.svelte`
  (the same layout in CSS). **Tests:** `tests/unit/collage.test.ts`, `tests/e2e/timeline.spec.ts`.

## Rules and pitfalls

- The order of a collage is the order of its row's Files (choice A on the mock-up): there is no order on the
  Timeline line. A swap therefore changes a sequence's order and Write's tiles too.
- The CSS layouts (PreviewShot's `.grid`, the timeline block's `.grid`) must match `collageBoxes`: a new count or shape
  changes both.

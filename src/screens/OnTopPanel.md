# `src/screens/OnTopPanel.svelte`

"On top of the picture" (AS-26, Kiva 2026-12-16, direction C: "arrange the row's picture in its panel"): the section
under a picked row's panel (`TimelinePanel.svelte`) that arranges the clips on top of its picture. Left, the frame
(`PlaceFrame.svelte`, `big`, the row's first picture behind): the picked clip's box to drag and size, the row's other
places as numbered outlines (a click picks the first clip in that place). Right, a line for each place
(`OnTopLines.svelte`). Under them, the picked clip's controls (`InsetPanel.svelte`). Add a clip on top (`AddMenu`:
Choose a file… / Reuse a file…) puts one at the row's start, or at the playhead when it is inside the row. A row with
no clip on top shows only that Add, small and quiet.

- **Used by:** `screens/TimelineTracks.svelte` (Write only; Review has no panel). **Tests:** `tests/e2e/inset.spec.ts`,
  `layers.spec.ts` (Reuse a file's window over the big preview); `tests/unit/ontop.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- It changes nothing itself: every change is the tracks' handler (`moveInset`, `trimInset`, `setInset`, `dropIt`,
  `editInset`, `addInset`, and Reuse a file's `putInset`), as the inset lane's were (AS-22).
- `picked` is the tracks' `insetPicked` (`<row id>/<n>`), bound both ways; a corner or size button clears `box`.
- File names are the script's: in `data-hide` (the lines' names, the picked clip's name); the frame's outlines carry
  the name only in their aria-label.

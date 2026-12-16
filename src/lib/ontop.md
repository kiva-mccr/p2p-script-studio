# `src/lib/ontop.ts`

The clips on top of a row's picture (AS-26, Kiva 2026-12-16, direction C: "arrange the row's picture in its panel"),
as its panel and its tile show them: `onTopOf` lists a row's inset clips by place (numbered from 1 in the order each
place is first used, as the preview stacks them: `placeOrder`), `stripSpan` is the seconds the panel's time strip
stands for, and `trailSteps` steps the thin lines along the tiles' foot where clips overlap in time.

- **Used by:** `screens/OnTopPanel.svelte`, `OnTopLines.svelte`, `OnTopMap.svelte`, `TimelineTracks.svelte`.
  **Tests:** `tests/unit/ontop.test.ts`.

## Rules and pitfalls

- A row's clips are those that start in it (`InsetClip.id`), as `insetsOf` and `placeInset` give them: one that runs
  on past its row is still its row's, and only its line shows over the next rows.
- The numbers are the row's own (1, 2, 3 for its places), the same on the frame's boxes, the lines and the picked
  clip's controls; they are not stored anywhere.
- The strip goes a fifth past the row's end or the latest clip's end, so the dashed mark is never at its edge and a
  bar can be dragged past it.

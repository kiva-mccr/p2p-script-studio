# `src/lib/insetlines.ts`

The inset track's lines (AS-26, Kiva 2026-12-16, direction B "a line for each place, always open"): `insetLines`
groups the inset clips by place (`placeKey`), one line for each place in use, top first in `placeOrder` (the order each
place is first used), each line's clips in start order; `placeWords` words a place for its line's label ("Top left ·
small", "Placed by hand"); `lineUnder` says which line a pointer is over during a drag.

- **Used by:** `screens/InsetLane.svelte` (and `Place`, the type, `screens/TimelineTracks.svelte`).
  **Tests:** `tests/unit/insetlines.test.ts`, `tests/e2e/inset.spec.ts`.

## Rules and pitfalls

- A line's `place` always names `box` (undefined for a corner's line), so a clip carried onto a corner's line loses a
  box set by hand: `{ ...clip, ...place }` would keep it otherwise.
- Each box set by hand is its own place and its own line (clips in different boxes show together), all worded
  "Placed by hand"; the tiny frame on the label tells them apart.
- `lineUnder` takes tops and bottoms read when the drag starts (in the pointer's handler), never while the lane is
  being drawn (rules/screens.md).

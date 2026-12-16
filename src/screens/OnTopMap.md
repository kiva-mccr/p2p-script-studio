# `src/screens/OnTopMap.svelte`

The small map on a row's tile (AS-26, direction C): the frame in tiny (44 × 25 px wide, upright its own shape), with a
block for each place the row's clips on top use (`insetBox`).

- **Used by:** `screens/TimelineTracks.svelte`, inside the row's tile button, only for a row with clips on top and a
  tile at least 64 px wide. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It sits inside the tile's button, so it takes no click away: a click on it picks the row as the tile does.
- It sits under the tile's top right corner (30 px down), where the "Sequence · n" label and the ⋯ shown on hover
  (ActMenu.svelte) would cover it: the ⋯ once caught the click meant for it.

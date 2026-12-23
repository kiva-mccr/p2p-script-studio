# `src/lib/keeproom.ts`

`keepRoom`: an attachment that keeps a row of buttons as wide as the widest it has been since it was drawn, as its
`min-width` (KP-115: the Write · Review · History · Assets switch moved about 85 px between Write and Review,
112 px after RM-1, as Send back, Approve and Play came and went beside it).

- **Used by:** `screens/Header.svelte` (`.right`). **Tests:** `tests/e2e/editor.spec.ts` (the switch keeps its place).

## Rules and pitfalls

- It measures the children (their widths and the row's gaps), never the row itself: the row grows into free space,
  and its own width would ratchet up with the window. Children's widths don't change when the row wraps.
- A `min-width`, not padding: padding is outside the flex basis, so the row still took an equal share of the free
  space and the switch moved (tried first). `min(…, 100%)` lets a narrow window still wrap.
- Children's sizes are watched (a ResizeObserver on each, renewed when children come or go), so Play turning into
  its time counts too. The min-width changes nothing it measures, so it never loops.
- The room is kept for as long as the row is on the page; a new script's bar starts afresh. The switch's own width
  still changes by a count's badge (about 13 px), shown on the tab you're not on: its right edge stays put.

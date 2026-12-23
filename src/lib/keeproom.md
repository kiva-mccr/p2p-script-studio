# `src/lib/keeproom.ts`

`keepRoom(when)`: makes an attachment for a row of buttons that keeps it as wide as the widest it has been, by an
empty first child (`.room`, the row's own markup) as wide as is missing (KP-115: the Write · Review · History ·
Assets switch moved about 85 px between Write and Review, 112 px after RM-1, as Send back, Approve and Play came and
went beside it).

- **Used by:** `screens/Header.svelte` (`.right`, `when` is the tab). **Tests:** `tests/e2e/editor.spec.ts` (the
  switch keeps its place), `tests/e2e/intro.spec.ts` (RM-2's double-click in Review).

## Rules and pitfalls

- It measures the children but the room (their widths and the row's gaps), never the row itself: the row grows into
  free space, and its own width would ratchet up with the window.
- The room is a child, not padding or a `min-width`: padding sits outside the flex basis, so the row still took an
  equal share of the free space and the switch moved; a `min-width` replaced `fit-content` and a row grown past it
  wrapped its buttons. The room has `margin-right: -4px` so it adds no gap.
- Measured once, a frame after `when()` changes, not on every change of size: re-laying out the bar from a
  ResizeObserver while Play turned into its time, under a double-click on a row in Review, made the second click
  select another word (RM-2's test, CI on PR 987). So Play growing mid-tab still nudges the switch, as before.
- The room is kept for as long as the bar is on the page; a new script's bar starts afresh.

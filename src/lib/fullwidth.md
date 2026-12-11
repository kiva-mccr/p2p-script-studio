# `src/lib/fullwidth.ts`

The timeline's drawer spans the whole width (SB-25): `fullWidth` sets its side margins so that it runs from the
window's left edge, or the side docked on the left (DK-1, `aside.left`), to the side panel (Planning, Comments, Wiki: their tabs, or the open panel), though it sits in the
script's column (at most 1,180 px). The script's columns keep their width above it. In Review (`right` false) it
stops at the comments column on the right: reaching over it squeezed the comments into the space above the drawer.

- **Used by:** `screens/Timeline.svelte` (`use:fullWidth`). **Tests:** `tests/e2e/timeline.spec.ts`.

## Rules and pitfalls

- Margins only (negative), never `position: fixed`: the drawer must stay `position: sticky` in the page's flow, so
  that at the end of the script it rests under the last row (SB-4) and `pinDown` can still measure it.
- Measured from the column's content box (its padding left out) and `.page > aside`; the right edge is never past
  the window's `clientWidth` (the browser's scroll bar).
- Never measured while the screen is being made (AR-10d, as lib/pindown.md): the ResizeObserver's first call is the
  first fit, before the first frame is drawn.
- Opening a side panel swaps its `aside`, so a MutationObserver on `.page` watches them again (there can be two).

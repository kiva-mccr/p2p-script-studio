# `src/screens/PlaceFrame.svelte`

The video's frame in small, with the picked inset clip's box in it (AS-25, Kiva 2026-12-16: "common patterns but also
custom placement"). Drag the box to put it anywhere, its corner to size it; arrow keys move it one percent, with Shift
they size it. The corner and size buttons beside it (`InsetPanel.svelte`) stay the common places.

AS-26 (direction C): in a row's "On top of the picture" section it is `big`, with the row's picture behind (`back`),
the picked clip's place number, and the row's other places as quiet numbered outlines (`others`, `data-place-other`):
a click on one picks its clip (`onPick`). With no clip picked (`hidden`) there is no box to drag.

- **Used by:** `screens/OnTopPanel.svelte`. **Tests:** `tests/e2e/inset.spec.ts`; `freeBox` in `tests/unit/inset.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- It changes nothing itself: `onBox` gets the place once, on letting go (a drag under one percent is a click).
- The box keeps the frame's shape: one width, in whole percents (`freeBox`, lib/timeline.ts, which also keeps it inside
  the frame). A drag snaps to the corners' margin (4 %) and the middle within 2 %; Alt drags freely. Keys never snap.
- The frame's size is read when a drag starts (in the pointer's handler), never while the panel is being made.

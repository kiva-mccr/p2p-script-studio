# `src/screens/CollageArrange.svelte`

The collage's places in the timeline panel (a place: one picture, or a few that take turns there, AS-12, showing the
first and all their numbers), placed as they will be in the frame (Kiva, 2026-12-08): four in a 2×2
grid, else side by side, stacked when the video is upright. Drag one onto another to swap them; a focused picture
swaps with its neighbour on an arrow key. Its own file so TimelinePanel.svelte doesn't grow.

- **Used by:** `screens/TimelinePanel.svelte` (only in Collage, with two pictures or more).
  **Tests:** `tests/e2e/timeline.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Places come from `collageBoxes` (lib/collage.ts), as the preview and the exports draw them.
- A swap goes into the row's Files through `onSwap` (two places' numbers; the panel's `setPlaces`, `swapPlaces`): the
  order is the Files order, never kept here. A place of a few pictures moves whole.
- The drag is pointer events with pointer capture (not HTML drag and drop, which carries the picture as a file:
  see the tile drag fix, lib/filedrag.md); the spot under the pointer is found with `elementsFromPoint`, past the
  dragged tile (it follows the pointer, so it is always on top).
- The small pictures are Timeline's `picture` snippet, like the panel's chips; the file names are in the
  `aria-label` only (Feedback's Cover sees no text).

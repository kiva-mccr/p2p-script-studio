# `src/screens/StitchLayer.svelte`

What stitches draw over the open stack of clips on top (SW-1b, drawn inside InsetStack.svelte's layer, so its `y` is
from the Pictures track's top and negative above it): a dashed thread from each stitched end down its cut to what it
holds on to with a dot there (faint; bold for the picked clip; a red dot where a stitch found nothing), a ready-made
end drawn the same way (SW-2, `data-ready`: Stop when it cuts the clip, down to its row's end; Fit its turn to its
row's end, or a dot on its line where the next clip in its place starts), a red note
where a stitch carries a clip past the script's end (Kiva 18:21Z), the spots an end can hold on to while one is
picked or dragged (a diamond on each row's edge, a circle halfway through a row where nothing is said (SW-4), the words said on a band along the tiles' foot), the dotted thread
and ring from a dragged end to the pointer once it is off its line (Kiva 17:48Z), and the hint while picking.

- **Used by:** `screens/InsetStack.svelte`. **Tests:** `tests/e2e/stitch.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Threads are keyed by clip and side (`<row id>/<n> start`): only the one that changed eases (Kiva 18:01Z: a list
  reused by position slid them all). They ease only when a stitch moves them, never while an end is dragged freely.
- The ring and its thread stay inside the timeline (Kiva 18:03Z): clamped between the room's top and the tiles' foot.
  No label by the pointer (Kiva 17:48Z).
- Spots are buttons with `data-spot` (the drag finds them under the pointer through `elementsFromPoint`); the other
  clips' ends carry `data-clip-end` in InsetStack. Words and file names are `data-hide` for Feedback's Cover.
- Zoomed out, words without room are left out (`roomy`): only the row edges and the clips' ends remain.

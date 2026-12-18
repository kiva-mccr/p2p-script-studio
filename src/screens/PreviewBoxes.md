# `src/screens/PreviewBoxes.svelte`

The boxes on the preview that can be grabbed (clip unification step 7, AS-23 / AS-30d, Kiva's picks 2026-12-16): clips
on top on show and the picked collage row's places. Drag moves, a click without moving picks (its panel opens) and
shows handles (four corners, each sizing from the opposite corner, and a middle dot sizing around the middle: right or
down grows), a click on the picture away from the boxes lets go. Snapping from lib/boxsnap.ts with a yellow guide; Alt
is exact. A collage place has its number and colour ("1 · river.mp4"); pointing at one lights it in the panel.

- **Used by:** `screens/TimelinePreview.svelte`. **Tests:** `tests/e2e/collage.spec.ts`, `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It keeps only the drag: `live` (bound up) is the box being moved, so the picture in it follows; the place is written
  once, on letting go (`onPlace`), as one change and one Undo step.
- A corner never sizes past the frame's edge from the corner kept still (else `freeBox` moved that corner); a drop
  that rounds back to where it was writes nothing (`sameBox`); `live` is cleared on a lost capture and when the boxes
  go mid-drag (Space plays), so the picture never stays at a half-dragged box (fresh-eyes review on PR 819).
- `live` is unrounded while dragging (`freeBox(..., true)`), so the box follows the pointer smoothly; it is rounded to
  whole percents only on letting go. Sized from the middle dot it is rounded by `roundAround`, which keeps the middle
  still (Kiva 2026-12-18: rounding mid-drag stepped ~13 px and the two edges moved in turn, so the middle wobbled).
- A press that moves under 3 px is a click. The middle dot sits in the box's middle: a drag from there sizes it.
- The layer takes clicks only while a box is picked (`holding`); the boxes carry `data-stack-keeps` so a press there
  doesn't close the open stack of clips on top.
- Shown only while not playing, and never in Review (Timeline.svelte gives no boxes then).
- Use as (AS-31a, Kiva 2026-12-16, lib/swap.ts): a box's right-click is its `Grab.acts` (its clip's Use as ways; a collage place's by its first picture).

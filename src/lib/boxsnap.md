# `src/lib/boxsnap.ts`

Box snapping on the big preview (clip unification step 7, AS-30d, Kiva's picks 2026-12-16 15:51-15:55Z): `snapMove` for a
box dragged, `snapSize` for one sized from a handle, each giving the box and the yellow guide lines to draw. `Grab` is a
box that can be grabbed there (screens/PreviewBoxes.svelte).

- **Used by:** `screens/PreviewBoxes.svelte`, `lib/grabs.ts`. **Tests:** `tests/unit/boxsnap.test.ts`,
  `tests/e2e/collage.spec.ts`.

## Rules and pitfalls

- Boxes are percents of the frame in its own shape (`FreeBox`, like a clip on top's and a collage place set by hand):
  one `w` for both ways, so a size snap is one number. The caller keeps it inside the frame (`freeBox`), unrounded
  while dragging and rounded on letting go; a box sized around its middle is rounded by `roundAround` (middle still).
- Lines: 0, the 4 % margin, thirds, the middle, 96 %, 100 % and the other boxes' edges; sizes ¼ ⅓ ½ ⅔ ¾ and whole,
  within `NEAR` (1.5 %). Never seconds: the timeline's snapping is lib/snaps.ts, kept apart.
- A size snap that lands on a round size draws guides along the edges that moved; one onto a line draws that line.
- Alt (`exact`) never snaps.
- `acts` (AS-31a): a box's right-click list, given by Timeline.svelte (its clip's Use as ways).

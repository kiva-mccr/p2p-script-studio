# `src/screens/PlaceSize.svelte`

A place's size in a timeline panel (clip unification, Kiva's picks 2026-12-16): S M L Full (25, 33, 50, 100 % of the
frame's width, `SIZES` in lib/spots.ts) with a marker always showing where the size sits along them, and the size typed.

- **Used by:** `screens/CollagePlaces.svelte` (a collage place), `screens/InsetPanel.svelte` (a clip on top).
  **Tests:** `tests/e2e/collage.spec.ts`, `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It keeps nothing: the caller keeps the place's middle (a collage place) or its spot (a clip on top) for a new size.
- The group is named "Size" (tests find the buttons by it); the number box "Size, % of the frame's width".

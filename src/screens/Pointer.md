# `src/screens/Pointer.svelte`

The pointer that shows where a helper's gesture starts: it glides to a point (the middle of the sign), taps twice
and is gone after 2.4 s.

- **Used by:** `screens/Intro.svelte` (HP-8), `screens/Tour.svelte` (the helpers part, HP-9; a card with a demo shows
  that instead, TourDemo.md).
  **Tests:** `tests/e2e/intro.spec.ts`, `tests/e2e/meet.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It never takes the real pointer (`pointer-events: none`) and is hidden from screen readers.
- With reduced motion it does not glide: it is at the sign at once.

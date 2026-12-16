# `src/lib/places.ts`

A collage's places for both the row panel and the big preview (clip unification steps 3 and 7): `collagePlaces` (each
place's pictures and its cell now) and `placeByHand` (the row's Timeline line with one place set by hand).

- **Used by:** `screens/TimelinePanel.svelte`, `lib/grabs.ts`, `screens/Timeline.svelte`. **Tests:** `tests/e2e/collage.spec.ts`.

## Rules and pitfalls

- A place set by hand writes the layout out (the app's own named), or past three places every place's box, so the
  others never move.

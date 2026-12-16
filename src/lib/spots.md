# `src/lib/spots.ts`

A clip on top's spot and size (clip unification step 7, AS-30d, Kiva's picks 2026-12-16): nine spots 4 % in from the edges
(`SPOTS`, `spotBox`), sizes S M L Full (`SIZES`, 25 / 33 / 50 / 100 %), which spot a place sits in (`spotOf`, -1 =
Custom), and a box back as a place (`placeOf`).

- **Used by:** `screens/InsetPanel.svelte`, `screens/PlaceSize.svelte`, `lib/grabs.ts`. **Tests:** `tests/unit/boxsnap.test.ts`,
  `tests/e2e/inset.spec.ts`.

## Rules and pitfalls

- `placeOf` writes the old words (`top left small`, AS-22) whenever they say exactly that box, else a box set by hand,
  so a script keeps its words where it can. The old sizes stay 24 / 34 / 44 %: S M L (25 / 33 / 50) are new boxes.
- A box wider than the frame less both margins is centred (Full sits in every spot): the panel keeps the spot picked
  as an anchor so a new size goes back to it.

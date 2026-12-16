# `src/lib/insetstack.ts`

Where each inset clip's strip lies on the timeline's Pictures track (AS-26, Kiva's drawing, 2026-12-16): `stackOf`
gives the script's lines (one per place in use, bottom first, as `placeOrder`) and, for each place (`placeKey`), its
line, whether it plays in the top half of the picture (`playsHigh`, from `insetBox`) and its step in that band.
`placeWords` names a place for its line's label: "Top left · small", or "Placed by hand".

AS-29b: `stackOf(insets, layers)` puts the lines in the script's layers order (`placeOrder`), and a listed place with
no clips becomes an empty line where it is listed; `showingAt` takes the layers too.

AS-29: `fitIn` (where a clip fits in a line without overlapping: the nearest free gap, or null), `trimRoom` (how far
a clip's ends may go before the next clip in its line) and `showingAt` (the clips on show at a moment, one per place,
front first: the "Now" badge). Each line carries its place (`corner`, `size`, `box`) for a clip dragged onto it.

- **Used by:** `screens/InsetStack.svelte`. **Tests:** `tests/unit/insetstack.test.ts`.

## Rules and pitfalls

- A place's band goes by its box's middle: a box set by hand that straddles the middle line goes by which half holds
  its middle (exactly on it counts as low).
- Steps go round after three, so a band with many places never runs off the tile; strips then share an edge, and the
  open stack still gives each place its own line.

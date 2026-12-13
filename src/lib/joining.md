# `src/lib/joining.ts`

Joining lines (HI-4b; mock-up agreed by the user 2026-12-09, https://claude.ai/artifact/PPCoEAeVVXPHxH1QSiqRCk):
which dots are lit (`toggleLit`, `moveBase`), what each lit version offers for every cell of the base's rows
(`offers`), how an offer differs from the base (`pieces`), which picks count (`taken`), and the script a join makes
(`joined`). Plain functions: nothing here reads or writes a file.

- **Used by:** `screens/History.svelte`, `screens/HistoryJoin.svelte`. **Tests:** `tests/unit/joining.test.ts`,
  `tests/e2e/history.spec.ts` (the HI-4b tests).

## Rules and pitfalls

- Lit dots are a list in the order they were lit; **the first is the base**. Turning the base off makes the next lit
  dot the base; the last lit dot can't be turned off. The ring dropped on a dot makes it the base, the old base goes
  dark and the other lit dots stay.
- Rows come from the base and are matched by id. A row only another version has is not offered (not built: a join
  can't add or remove rows yet); a version without a row offers nothing for it.
- The columns are the fields comments know (`comment` in lib/fields.ts): Dialogue, On screen, Files. A Files cell is
  taken whole (the user's pick on a card, 2026-12-09), through `fieldText` / `setFieldText` like any other.
- A pick is kept by its words and the ids of the versions that offered them (`Picks`), not by its place: it counts
  only while one of those versions is lit and still offers those words, and comes back when its dot is lit again.
  The same words from another dot are not that pick.
- `joined` copies the base; it never changes the script it was given.
- `pieces` is jsdiff's `diffArrays` (the `diff` package, BSD-3; SM-2, 2026-12-13, the user's pick: it replaced our
  own n × m table, and `matchHeard` in lib/timeline.ts shares it). jsdiff gives a dropped run before the added one;
  `pieces` swaps them so the added words come first, as before. It splits on spaces, or on lines for a Files cell, and shows plain words: formatting
  marks are not drawn in a cell to take.

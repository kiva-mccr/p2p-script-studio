# `src/lib/selecting.ts`

Review's selection (RV-31, replacing RV-22's Comment button): `selectedIn(cell)` gives the words selected in one cell
and a copy of their range, and `typesText(e)` tells a key that types from a shortcut.

- **Used by:** `Review.svelte` (a cell's `mouseup`), `ReviewComments.svelte` (the waiting box). **Tests:**
  `tests/unit/selecting.test.ts`, `tests/e2e/review.spec.ts`.

## Rules and pitfalls

- A selection across two cells, or of only spaces, is nothing (`null`), as before.
- The range is cloned: the live one changes as soon as the selection does.
- Space never counts as typing: it plays and pauses the script (AU-9).

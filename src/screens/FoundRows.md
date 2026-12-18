# `src/screens/FoundRows.svelte`

Under a script on the list, the rows that say the words searched for (IM-2): "Row 3 · Down · Dialogue", then the
row's words with the found ones marked. A row is a link (`findLink`) that opens Write at that row with Find holding
the words; after three, "N more in this script" opens at the fourth.

- **Used by:** `screens/List.svelte`. **Tests:** `tests/e2e/searchall.spec.ts`, `tests/e2e/untrusted.spec.ts` (text only).
- **Tour:** none.

## Rules and pitfalls

- Imports only types from lib/searchall.svelte.ts (the column names are here), so the list's start-up stays small.
- A script's words are text, never HTML (`Marked`).
- Rows are keyed by their number, never their id: a hand-written script.md can have rows with no id (KP-23), and
  two empty keys stopped the list (as KP-22 in Write).

# `src/lib/wordchanges.ts`

`wordChanges(was, now)`: a cell's change in History as one line of HTML, the removed words in `<del>` and the added
ones in `<ins>`, formatting drawn as Write draws it (UI-6, Kiva's pick of board C,
https://claude.ai/artifact/5fGeoutZwMkZ7gu72T9aF3). Null when the line reads better as before and after; History
then shows the old line struck and the new one, as it did before.

- **Used by:** `screens/History.svelte`. **Tests:** `tests/unit/wordchanges.test.ts`, `tests/e2e/history.spec.ts`.

## Rules and pitfalls
- Words come from the `diff` package (`diffWordsWithSpace`, already used for rows in lib/timeline.ts and
  lib/joining.ts): no word comparing of our own.
- The marks go through `toHtml` as private-use stand-ins and become `<del>`/`<ins>` after, so the words stay escaped
  by `toHtml` and formatting around a change still draws. That only holds when no changed stretch holds a mark's
  characters (`* ~ < > [ ] @`) or a line break, and no equation is in either text: those get null.
- `around` (CM-3, a resolved comment's card): the unchanged words beside each change are cut to that many, "…" for
  the rest; History passes none and shows the whole line.
- Null too when more than half the letters changed (`MOST`): a rewrite reads better as before and after.

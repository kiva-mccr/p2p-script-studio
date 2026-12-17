# `src/lib/undoes.ts`

A suggestion that undoes an earlier one (CM-8, issue #787): `undoes` finds the accepted suggestion on the same cell
that the new words take back, `wordings` the selected words as each saved version wrote them, for Pick from before.

- **Used by:** `screens/SuggestPast.svelte`, `screens/UndoWarn.svelte` (`mayUndo`), `screens/ReviewComments.svelte`. **Tests:** `tests/unit/undoes.test.ts`.

`mayUndo` (#787) finds the earlier comments and suggestions, anyone's, whose change put in the words a new comment
is on: a hand Resolve's line change (CM-3, `Thread.change`), words typed over (RV-24, `gone`), an accepted suggestion.

## Rules and pitfalls

- `mayUndo` matches by overlap, not exactly: the selected words hold a stretch the change put in, or sit inside one.
  A line change is compared as the page shows it (`look`), word by word with `diff` (jsdiff, as History).

- Exact match on the whole cell (plain, as quotes are): with the new words, the cell reads as it would with that
  suggestion's words swapped back. Comparing whole cells means a bigger or smaller selection still matches.
- A wording counts only where the text before and after the selected words is today's, so a version that changed
  other words of the cell isn't offered (picking it would put in more than the selected words held).
- Versions are read with `parseVersion` (rules/script-format.md); the same text saved again is read once.

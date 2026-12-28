# `src/lib/notemarks.svelte.ts`

The words Past lessons' cards are about, marked in Write's rows (WL-2e, Kiva's picks 2026-12-28, mock-up
https://claude.ai/artifact/2efTxNmzTW295efknNZ4g1): blue with a dashed line (`note`), the clicked card's stronger
(`note-on`), and a line at the edge of a row a note is on as a whole. `noteMarks` is what to mark now; `wordsIn`
finds words in a field's drawn text.

- **Used by:** `screens/PastLessons.svelte` (says which words, and which card is clicked), `screens/Write.svelte`
  (marks them, through a `QuoteMarks` of its own), `screens/WriteRow.svelte` (the whole-row line).
  **Tests:** `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Marked only while the list is open: `PastLessons` shows nothing here when it folds or goes.
- `wordsIn` reads as loosely as `hasWords` (lib/assist.ts, the same `loose`), or a card would show with nothing
  marked: the comments' own finder (`rangeOf`) wants the exact words, and an assistant changes case and quote marks.
- Whole words only: a flag on "it" must not mark the middle of "with". A flag that quotes part of a word keeps its
  card, with nothing marked.
- Nothing says which column a note's words were in: they are marked in Dialogue and On screen both, the first place
  in each.
- A citation's label is on the page but not in the words copied, so it is passed over; an equation is read by its TeX.
- Below the comments' marks (`priority: -1`): where both are on the same words, a person's comment is on top.
- Only plain values are kept here, never a function made in a screen (rules/screens.md).

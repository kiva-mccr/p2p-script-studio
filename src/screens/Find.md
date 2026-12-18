# `src/screens/Find.svelte`

The find and replace bar in Write (AP-32, board 44): Find, the count ("2 of 4"), ↑ ↓, Match case, Whole words,
Replace with, Replace, Replace all, ×. The logic is `lib/find.ts`.

- **Used by:** `screens/Write.svelte` (open while `finding`). **Tests:** `tests/e2e/find.spec.ts`,
  `tests/e2e/longscript.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Matches are CSS highlights (`find`, `find-on` in `app.css`) on the fields' formatted text (`.shown`) and the Files
  chips' words, so not inside a box while it is being typed in (as with RV-13's quotes). Section titles are boxes,
  which highlights can't reach: their matches go back to Write (`titles`, block → start, end, on), which lays the
  same letters see-through behind the box and tints only the matched words (#190: tinting the whole box looked as if
  the whole title matched).
- The marks are drawn above the comments' quote marks (`priority` 1 and 2; theirs is 0), in a stronger yellow than
  theirs: at equal priority the comments' marks, set later, covered a match inside a quote, and the count named a
  word nobody could see (#215).
- The marks are set again after every change to the script (`JSON.stringify(script.blocks)`), and removed with the bar.
- Only drawn rows are marked (AR-10b): a far row is a box (lib/rowwindow.md), and the effect reads `writeRows.isFar`
  for every row, so a row gets its marks once it is drawn. Each field is looked up and read once for all its
  matches, and its marks (StaticRanges, as lib/quotemarks.md) are kept while its drawn element, first node, text and
  matches are the same, so Enter and rows drawn while scrolling only repaint. Typing "sugar" on the 240-row script
  went from freezes of 130-210 ms slowed (our code 80-150 ms) to 57-66 ms (our code under 16 ms).
- Replace goes on to the first match not before the words just put in, so replacing "leaf" with "leaves" never stops on
  its own replacement.
- Replace all tells the Editor what it did (`onDeleted`); the Undo bar takes back its Ctrl+Z step, so nothing is copied.
- Replace and Replace all are steps for Ctrl+Z (`lib/steps.ts`), also with the cursor in Find or Replace with: there
  Ctrl+Z undoes the script, not the box's words, and the cursor stays in the bar.
- A match in a folded column opens that column when stepped to (`onUnfold`).
- Enter in Find steps, in Replace with replaces; Esc in either closes. The focus stays in the bar while stepping.
- `findOnly` (YT-1c, a published script): Replace with, Replace and Replace all are not drawn.
- `seek` (IM-2): words from the script list's search, taken once (`onSought` clears them in the Editor, or every
  Ctrl+F after brought them back). The bar takes them and goes to their first match in that row
  ("2 of 2"); when Find can't see them there (a file's name, which Find never searches), it brings the row into view.

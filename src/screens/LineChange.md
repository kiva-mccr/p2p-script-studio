# `src/screens/LineChange.svelte`

On a hand-resolved comment's card (CM-3, issue #781, the user's pick A): how its line changed while the comment was
open, from the resolve's `was` and `now` (`Thread.change`, lib/comments.ts): only the changed words marked, four
words around (lib/wordchanges.ts `around`), else old struck → new, or "the line didn't change". A whole-row
comment (CM-12, the user's pick A) passes `row` (`Thread.rowChange`): each column that changed, named, marked the same
way (Images & files: names taken off struck, names put on), or "the row didn't change".

- **Used by:** `screens/CommentCard.svelte`. **Tests:** `tests/e2e/comments.spec.ts` (CM-3, CM-12), `tests/unit/wordchanges.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- Its `{@html}` needs no `use:math`: `wordChanges` gives null for a line holding `$`, so an equation shows as words.
- Looks like CommentCard's RV-24 "was" note on purpose: the two sit in the same place on a resolved card.
- Spaces alone are no change ("the line didn't change"). An empty side shows no lone arrow: an emptied line is the old
  words struck "(now empty)", a filled one just the new words.
- `was`/`now` hold the cell's saved text (marks and equations as written, as History compares), not what the page shows.

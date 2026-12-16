# `src/screens/SuggestPast.svelte`

Under a suggestion's new words in Review's box (CM-8, issue #787, the user's pick A, mock-up
https://claude.ai/artifact/MJMhvWGu3zHYnrXBrFeT4D): a note when the new words put back what an accepted suggestion
changed away from, with See it (its card in Resolved, flashed), and "Pick from before", the selected words as
History's versions of this line wrote them, oldest first, the words as they are now last.

- **Used by:** `screens/ReviewComments.svelte`. **Tests:** `tests/unit/undoes.test.ts`, `tests/e2e/review.spec.ts` (CM-8).
- **Tour:** none.

## Rules and pitfalls

- Only suggestions, only an exact match (the user's pick): the cell with the new words reads exactly as it did
  before that suggestion was accepted (lib/undoes.ts). It never blocks Add suggestion: a reviewer may mean it.
- History is read only when Pick from before is opened (`past`, the line's versions): every version is parsed, which
  is too slow to do on every key.
- A version where the rest of the cell read differently gives no wording: only the selected words' own changes show.

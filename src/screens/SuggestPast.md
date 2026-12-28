# `src/screens/SuggestPast.svelte`

"Pick from before" under a suggestion's new words in Review's box (CM-8, issue #787, the user's pick A, mock-up
https://claude.ai/artifact/MJMhvWGu3zHYnrXBrFeT4D): the selected words as History's versions of this line wrote them,
oldest first, the words as they are now last. A pick fills the box.

- **Used by:** `screens/ReviewComments.svelte`. **Tests:** `tests/unit/wordings.test.ts`, `tests/e2e/review.spec.ts` (CM-8).
- **Tour:** none.

## Rules and pitfalls

- It says nothing about an earlier change being undone: that note was taken out (CM-13, lib/wordings.md).
- History is read only when Pick from before is opened (`past`, the line's versions): every version is parsed, which
  is too slow to do on every key.
- A version where the rest of the cell read differently gives no wording: only the selected words' own changes show.

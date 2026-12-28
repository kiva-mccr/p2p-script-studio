# `src/screens/LessonMark.svelte`

The bookmark in a card's corner (WL-1): plain, it opens "Save as a lesson"; saved, it is blue with a + and opens the
lesson's page where a wiki can answer. One button for comments and for an assistant's notes (WL-5).

- **Used by:** `screens/CommentCard.svelte`, `screens/PastLessons.svelte`. **Tests:** `tests/e2e/lessons.spec.ts`,
  `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It sits before a comment's time, not after it: the ⋯ helper (HP-1) covers the card's top right corner. A card with no
  time there leaves that corner free itself.
- The window it opens is drawn by the Editor (`asking`, lib/lessons.svelte.ts), over the whole page.

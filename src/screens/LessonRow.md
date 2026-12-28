# `src/screens/LessonRow.svelte`

What a lesson's row said when it was saved (WL-3), each field under its name, the words the comment was about marked
as Write marks a comment. `short` (the wiki list's unfolded lesson) shows only the field the comment was on.

- **Used by:** `screens/LessonView.svelte`, `screens/LessonList.svelte`. **Tests:** `tests/e2e/lessons.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The mark is cut in so that formatting and equations stay whole (`marksIn`); where it can't be, or the quote is no
  longer there, the field shows with no mark.

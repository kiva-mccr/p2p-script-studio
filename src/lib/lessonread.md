# `src/lib/lessonread.ts`

A lesson's page read back into its parts (WL-3), so the wiki shows it as the comment it came from, and the order and
the "from" line of the wiki list's Lessons. Reads what `lessonPage` (lib/lessons.ts) writes. No library: the shape is
our own.

- **Used by:** `screens/Wiki.svelte`, `WikiPage.svelte`, `LessonList.svelte`, `LessonView.svelte`, `LessonRow.svelte`.
  **Tests:** `tests/unit/lessonread.test.ts`, `tests/e2e/lessons.spec.ts`.

## Rules and pitfalls

- `readLesson` leaves nothing out: a line of the four known sections it doesn't know makes it null and the page shows
  as text; any other section is `more`. A change to `lessonPage` changes this in the same PR (the round-trip test).
- A page in `wiki/Lessons/` is a lesson in the list even when its front matter is gone; only the card needs it.
- The order is by the day it was saved, not the file's time: a comment ending rewrites the file (CM-6).

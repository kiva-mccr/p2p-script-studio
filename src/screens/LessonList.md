# `src/screens/LessonList.svelte`

The Lessons in the wiki's list (WL-3, Kiva's picks 2026-12-28, mock-up https://claude.ai/artifact/87SKuMBD5ZQ248VnXcafsB):
the newest three and Show all, each with the script, row and day it came from; a click unfolds the row and the comment
in place, with Open page. After them the rules with no comment: each list line of a page that counts as lessons.

- **Used by:** `screens/Wiki.svelte`. **Tests:** `tests/e2e/lessons.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Which pages count is Screen with an assistant's own list (`readPicked`, lib/screenpages.md), set there or from the
  page's ⋯ menu: one answer to which pages hold rules, never a second mark.
- `every` (a search) shows all that match, with no Show all.
- A lesson that isn't in the written shape unfolds to Open page only.

# `src/screens/LessonView.svelte`

A lesson's wiki page shown as the comment it came from (WL-3, Kiva's pick "Like a comment card" 2026-12-28, mock-up
https://claude.ai/artifact/87SKuMBD5ZQ248VnXcafsB): what the row said, the commented words marked, then one card with
the comment, its replies and how it ended.

- **Used by:** `screens/WikiPage.svelte`. **Tests:** `tests/e2e/lessons.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It only shows. The page's file is unchanged and is edited as text through WikiPage's Edit page.
- Everything on the page shows: a section someone added is drawn under the card (`more`, as an older version is
  drawn: pictures, calculators, [[links]]), and a page that isn't in the
  written shape gets no card at all (`readLesson` gives null, lib/lessonread.md).
- The words, names and files are people's: `data-hide` (NoteText carries its own).

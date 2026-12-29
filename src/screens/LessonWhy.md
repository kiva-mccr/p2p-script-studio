# `src/screens/LessonWhy.svelte`

The line for why a past lesson or an assistant's note applies, or doesn't (WL-7, Kiva's picks 2026-12-29, mock-up
https://claude.ai/artifact/DMNi2qzTWGxycS33WNs23u), under the card just answered in Past lessons: one line that can be
skipped, Save, and Undo.

- **Used by:** `screens/PastLessons.svelte`. **Tests:** `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The answer is kept before this line shows; the line only adds the reason. So nothing is lost by leaving it.
- The reason is a person's words: `data-hide`. It goes into the copies for the assistant, never who wrote it.

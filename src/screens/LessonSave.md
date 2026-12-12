# `src/screens/LessonSave.svelte`

The "Save as a lesson" window (WL-1, mock-up https://claude.ai/artifact/LSTYut2JbKoWmNjSeMiYBY): the lesson in one
line (Save stays greyed until it is typed, Kiva's pick) and the list of what is saved with it. Opened by a comment
card's bookmark or its right-click menu; the page is written by lib/lessons.ts.

- **Used by:** `Editor.svelte` (asked for by `CommentCard.svelte` through `asking`, lib/lessons.svelte.ts). **Tests:** `tests/e2e/lessons.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A `<Window>` (rules/screens.md); it can't be closed while saving. A failed save says so in the window and keeps
  what was typed.
- Drawn by the Editor, not the card: inside the side panel it sat under Write's column heads, and a card far from
  the view is taken out of the page (lib/cardwindow.md). The Editor closes it when the script closes.

# `src/screens/CameBefore.svelte`

"What came before" in Review's comment and suggestion boxes (CM-14, the user's picks 2026-12-29: a list on a line, in both
boxes; mock-up https://claude.ai/artifact/RU8wejXWW8cLf7JrQ79Mby): a line of numbers, These words / Whole row, and every
change newest first with who, how and why. It took the place of "Pick from before" (CM-8).

- **Used by:** `screens/ReviewComments.svelte`. **Tests:** `tests/unit/camebefore.test.ts`, `tests/e2e/review.spec.ts` (CM-14, KP-62).
- **Tour:** none.

## Rules and pitfalls

- History is read only when it is opened (`past`): every version is parsed, too slow to do on every key.
- What it found and whether it is open live in the comment box (`Seen`), per draft: the box is drawn anew when a comment
  becomes a suggestion, and the list must stay as it was. A box on other words starts folded and unread (KP-62).
- A wording is picked only under These words; in the whole row a change is only looked at. In a comment the words as
  they are now can't be picked (there is nothing to suggest).
- The list has its own scroll, and the box scrolls when taller than the window (ReviewComments' `.tall`): without that
  the Add button sat below a small window's edge.

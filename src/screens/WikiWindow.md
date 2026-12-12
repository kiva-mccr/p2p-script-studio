# `src/screens/WikiWindow.svelte`

The wiki from the script list (AP-69): the Wiki button opens the same `Wiki.svelte` in a wide window over the list.

- **Used by:** `List.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`, `cover.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Esc closes it, except while typing in a box (a page being edited).

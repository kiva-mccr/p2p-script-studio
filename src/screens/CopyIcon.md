# `src/screens/CopyIcon.svelte`

The small copy icon (two squares), or a tick when `done`: one drawing for every icon-only Copy button.

- **Used by:** `screens/CopyDetails.svelte` (after an error message) and `screens/Contact.svelte` (inside the Email
  and LinkedIn boxes). **Tests:** `tests/e2e/problems.spec.ts`, `tests/e2e/credits.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Drawn in `currentColor` and hidden from screen readers: the button around it carries the name and the fade.

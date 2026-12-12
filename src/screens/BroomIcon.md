# `src/screens/BroomIcon.svelte`

The broom icon (AS-3): on Assets' "Move … out" button and on the Undo toast that follows it. Broom C of the
mock-up (https://claude.ai/artifact/4oygLFFApoZujmY5vJL5nq), the user's pick, drawn after a picture they gave as
inspiration, not a copy of it.

- **Used by:** `screens/Prune.svelte`, `screens/Toasts.svelte`.
- **Tour:** none.

## Rules and pitfalls

- Stroke only, in `currentColor`, so it follows the button's or toast's text. Keep the detail low: it must read at
  16 px (checked at 16, 18 and 24 px when drawn).

# `src/screens/BroomIcon.svelte`

The broom icon (AS-3): on Assets' "Move … out" button and on the Undo toast that follows it. Broom C of the
mock-up (https://claude.ai/artifact/4oygLFFApoZujmY5vJL5nq), the user's pick, drawn after a picture they gave as
inspiration, not a copy of it.

- **Used by:** `screens/Prune.svelte`, `screens/Toasts.svelte`.
- **Tour:** none.

## Rules and pitfalls

- UI-7 left it hand-drawn (Kiva's pick is a settled decision) at Lucide's line weight, 1.75; the one icon not
  Lucide's, held by `rules.test.ts`'s list of pictures.
- Stroke only, in `currentColor`, so it follows the button's or toast's text. Keep the detail low: it must read at
  16 px (checked at 16, 18 and 24 px when drawn).

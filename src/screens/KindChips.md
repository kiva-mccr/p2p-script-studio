# `src/screens/KindChips.svelte`

The kind chips (AS-16a, Kiva's pick 2026-12-13, mock-up https://claude.ai/artifact/AFXYLLyV5izy86qxVaK93S): All,
Pictures, Videos, Sound, Documents, Links and, in the browser across scripts, Not in any row, each with its count.
What a chip holds is lib/browse.md (`fits`).

- **Used by:** `screens/SharedFiles.svelte`, `screens/Assets.svelte`. **Tests:** `tests/e2e/shared.spec.ts`,
  `tests/e2e/assets.spec.ts`, `tests/unit/browse.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- A chip with nothing in it is left out, so a script of pictures shows only All and Pictures; the picked chip stays
  even when Find or a change empties it, so it can be clicked away.
- Plain buttons with `aria-pressed`, not Bits UI's ToggleGroup: Bits UI is fetched only when a menu first opens
  (screens/ActMenu.md), and a chip row is too little to bring it into the first page load.
- The labels and counts are the app's words (no `data-hide`).

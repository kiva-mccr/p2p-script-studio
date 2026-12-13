# `src/screens/FileList.svelte`

The List view of Reuse a file (AS-16c, Kiva's picks 2026-12-13, mock-up https://claude.ai/artifact/AFXYLLyV5izy86qxVaK93S):
every file shown on one line, with its kind, length, pixels and file size as columns and, under its name, its script
and the rows using it. A heading sorts by it on a click and reverses on the next (TanStack Table's sorting); until
one is clicked, the grid's order (this script, then the others).

- **Used by:** `screens/SharedFiles.svelte`. **Tests:** `tests/e2e/shared.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- TanStack Table owns only the order: the window keeps what is ticked, the facts and what a click does, and hands
  them in as `lines` (a getter, so the table follows them). Lines are keyed by `key`, so sorting keeps focus and ticks.
- `enableSortingRemoval: false`: a second click reverses, a third goes back, never to "unsorted". Every column sorts
  smallest first on its first click; a file without the fact (a link's pixels) is always last.
- The name's button is the line's "tile" (class `tile`), so Space, Enter, double-click and Ctrl+A act as on the grid.
- A fact still being read is an empty cell, never "0".

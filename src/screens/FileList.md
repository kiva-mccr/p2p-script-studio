# `src/screens/FileList.svelte`

The List view of Reuse a file (AS-16c, Kiva's picks 2026-12-13, mock-up https://claude.ai/artifact/AFXYLLyV5izy86qxVaK93S):
every file shown on one line, with its kind, length, pixels and file size as columns and, under its name, its script
and the rows using it. A heading sorts by it on a click and reverses on the next (TanStack Table's sorting); until
one is clicked, the grid's order (this script, then the others).

- **Used by:** `screens/SharedFiles.svelte`, `screens/Assets.svelte` (AS-37b). **Tests:** `tests/e2e/shared.spec.ts`, `tests/e2e/assets.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- TanStack Table owns only the order: the window keeps what is ticked, the facts and what a click does, and hands
  them in as `lines` (a getter, so the table follows them). Lines are keyed by `key`, so sorting keeps focus and ticks.
- `enableSortingRemoval: false`: a second click reverses, a third goes back, never to "unsorted". Every column sorts
  smallest first on its first click; a file without the fact (a link's pixels) is always last.
- The name's button is the line's "tile" (class `tile`), so Space, Enter, double-click and Ctrl+A act as on the grid.
- A fact still being read is an empty cell, never "0".
- For the Assets tab (AS-37b): `rowsOf` and `onJump` add a last column, Rows, each number a button to that row (not
  sorted: no heading button); `editing` and `edit` draw a name box in place of one line's name (Rename). A line with
  no `uses` shows only `from` under its name.

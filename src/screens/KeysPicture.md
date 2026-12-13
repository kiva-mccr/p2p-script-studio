# `src/screens/KeysPicture.svelte`

The working picture of the `row-keys` helper in Settings › Help and helpers (HP-2): three made-up rows to type in. The row
keys really work in it (a new row, move, row to row, delete), with the grey line of keys (RowKeys.md) under the row
that has the cursor (`on`) or without.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing here touches a script. The keys are matched with `shortcuts.match`, so a changed key works here as in Write.
- A key it takes goes no further (`stopPropagation`): Ctrl+Enter or Esc must not reach Settings or the script behind.
- The last row can't be deleted, so there is always something to try.
- The On picture shows its line whatever the switch says: its rule beats `:root.no-row-keys` by being more exact.
- The two pictures are one over the other (`.pics.wide`), as in the mock-up: the line needs a row's width. Side by
  side it wrapped to four lines over the next row.
- A row's words are the app's own until typed in: `data-hide` from then on, for Feedback's Cover.
- The made-up rows must not use the example script's words (leaf, oxygen, factory…): cover.spec.ts tells the
  script's words from the app's by what is in `src/`, so borrowing them made the real script's lines count as the
  app's own. They are about a river.

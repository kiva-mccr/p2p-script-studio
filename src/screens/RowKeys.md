# `src/screens/RowKeys.svelte`

The keys under the row being typed in (HP-2, the `row-keys` helper; mock-up
https://claude.ai/artifact/LfgNAAZNgrdxLf43ZBxMox, the user's "Looks right"): one grey line, four keys as small key
caps with a word each (new row, move, row to row, delete).

- **Used by:** `screens/WriteRow.svelte`, `screens/KeysPicture.svelte`. **Tests:** `tests/e2e/shortcuts.spec.ts`,
  `tests/e2e/settings.spec.ts`, `tests/unit/shortcuts.test.ts` (`both`).
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- The keys are read from `shortcuts` (a changed key shows changed); an up and a down key that differ only in the
  arrow read as one cap, "Alt+↑↓" (`shortcuts.both`). Backspace is drawn ⌫ here only.
- The line never shows itself: `.row-keys` is `display: none` in app.css, and the row that has the cursor shows it
  (`:has(textarea:focus)` in WriteRow and KeysPicture). No script runs as the cursor moves.
- It takes no room: its row puts it in a box of no height at the foot, so it lies in the row's bottom padding and
  no row moves or grows as the cursor goes from row to row (the test compares the rows' boxes).
- Playwright calls a box of no height hidden: the height of none is on the wrapper, never on the line.
- `aria-hidden`: the keys are in Settings › Keyboard shortcuts, and a line that follows the cursor would be read
  out at every row.

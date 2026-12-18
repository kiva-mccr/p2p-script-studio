# `src/screens/RowCopied.svelte`

The "✓ Link copied" pill above a row's number after Copy link to this row (IM-3, `lib/rowlink.svelte.md`), or
"Couldn't copy" when the browser refused the clipboard.

- **Used by:** `WriteRow.svelte`, `ReviewRow.svelte`. **Tests:** `tests/e2e/rowlink.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It sits over the page (absolute, just above the number), so the row never moves when it shows. Its parent is the
  row's number cell, which must be `position: relative`.

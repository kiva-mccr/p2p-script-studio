# `src/lib/rowchange.ts`

A comment on a whole row (CM-12, Kiva's ask 2026-12-23, pick A): what it keeps of its row (`ROW_COLUMNS`: speaker,
dialogue, on screen, file names), which columns changed by a hand Resolve (`changedCells`, written as the resolve's
`changed`), and that record read back for the card (`columnChanges`, `Thread.rowChange`). CM-3's one-cell `line` is
lib/notes.svelte.ts and lib/comments.ts; the format is in docs/studio-folder.md.

- **Used by:** `lib/notes.svelte.ts` (writes), `lib/comments.ts` (`threads`), `screens/LineChange.svelte` (the type).
  **Tests:** `tests/unit/comments.test.ts`, `tests/unit/notes.test.ts`, `tests/e2e/comments.spec.ts` (CM-12).

## Rules and pitfalls

- Spaces alone are no change, as LineChange's "the line didn't change": a column whose words are the same is left out.
- A resolve's `changed` comes from the shared folder: only known columns and pairs of strings are handed over, so a
  hand-made file can't break the card. `{}` means the row didn't change; no `changed` means nothing was kept.
- A timeline-block comment keeps nothing (clip edits are codes, not words): Kiva's card on it is open.

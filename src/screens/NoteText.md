# `src/screens/NoteText.svelte`

Notes shown with their formatting, a line each, tick box lines as real check boxes (RV-26, #248): Review's planning
notes, and the notes for the writer (Send back, and Write's Comments tab).

- **Used by:** `Planning.svelte`, `Comments.svelte`, `SendBack.svelte`, `History.svelte` (comments and replies, KP-100). **Tests:** `tests/e2e/planning.spec.ts`,
  `tests/e2e/backnotes.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Lines come from `planLines` (`lib/planning.ts`): a tick box is only "- [ ] " or "- [x] " at a line's start.
- Without `onflip` the boxes are shown disabled (another reviewer's note in Send back).
- Only the box ticks, not its words (AP-71): a click on the words is the plan's way to edit. Each box is named
  by its words (`aria-labelledby`, ids from `$props.id()`). Lines carry `data-line` (plan.md's line number) and the
  measured words `.words`, so the plan can place the caret.
- A quote of the script (CM-7, lib/replyquote.ts): `> ` lines show as a quote; its last line `> — [Row 3 · Dialogue](#row/id)`
  is a button to the row with `onrow` (Write's Comments, Review), plain words without.
- Words pasted from a row (RL-1, lib/replyquote.ts) are a link in the sentence: with `peek` and `onrow` they are a
  `RowLink` (hover shows the row, a click goes there); without, plain words. Formatting that spans a link
  (`**bold [words](#row/a) bold**`) is not drawn across it: each piece is formatted on its own.

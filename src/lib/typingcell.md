# `src/lib/typingcell.svelte.ts`

The Write cell being typed in, and what was in it when typing started (CM-2, issue #784, the user's pick B: mock-up
https://claude.ai/artifact/6kAmHngew4JViwemZZn5WQ). While a cell is typed in, a save doesn't resolve the comments
whose words were typed over there (`lib/notes.svelte.ts`, `saved`); leaving the cell does (`left`). Meanwhile the
card stays in place, faded, with "Resolves when you leave this cell: old → new" (`Comments.svelte`).

- **Used by:** `screens/WriteRow.svelte` (start, stop), `screens/Editor.svelte` (onLeave), `lib/notes.svelte.ts`,
  `screens/Comments.svelte`. **Tests:** `tests/e2e/comments.spec.ts` (CM-2).

## Rules and pitfalls

- One cell at a time: focus going to another cell stops the first (its `focusout`) before starting the next.
- Focus moving inside the cell (its equation strip) isn't leaving it. The spell card is outside the cell, so opening
  it counts as leaving; harmless, as a fix there never brings the words back by itself.
- Leaving goes through `onLeave`, set by the Editor while the script is open, so a cell left as the script closes
  still resolves its comments with the script's folder.

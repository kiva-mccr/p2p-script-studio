# `src/screens/ReviewRow.svelte`

One row of Review (mock-up 4): its number (▶ while the script can play), RV-4's and RV-15's marks, Comment, the three
columns to read (or a dot for a folded one), the take to listen to, and the flag's note. Read only.

- **Used by:** `screens/Review.svelte`. **Tests:** `tests/e2e/review.spec.ts`, `longreview.spec.ts`, `play.spec.ts`,
  `visit.spec.ts`, `quoteclick.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- Split out of `Review.svelte` (AR-1), as `WriteRow` was out of Write: same markup and look. Its CSS is its own, so
  `.grid` and `.tag` are also in Review for the heading and removed rows.
- `{@attach near}` (lib/rowwindow.md) watches the row: in a long script Review swaps it for an empty box
  (`.far-row`) once it is far from the screen. The row and its box both carry `data-row` (the row window, `reveal`
  and a tab's place look them up by it) and `data-play` (Review's own look-ups); a cell has `data-row` with
  `data-field`, so a cell is always found with both.
- `onShown` is called after the cells are drawn, and again once their equations are (`renderMath`, here since a far
  row has none to fill in): Review then looks for the quotes in them. The effect lists everything that draws a cell
  again; a new thing that does must be added to it, or its quotes go unmarked.
- `in:grow` only while `growing()` (Only changed rows turned off): a row drawn as it comes near the screen must not
  grow in, or scrolling would push the page about.
- The files' previews (`FilePreviews`, Kiva 2026-12-10) sit above the Images & files cell, outside it. The cell
  keeps every file's name, one a line, so quotes are found as before (RV-34, Kiva 2026-12-14): a picture's name is
  laid over that picture with CSS anchor positioning (`anchor`, the `.file-col` box holds both) and shown on hover,
  or always while an open comment quotes it (`quoted`, from Review); any other file is a chip. Only the name's
  words take the mouse, so the rest of the picture still opens it.
- The files cell is its own `<p>` branch: the other cells' first node must stay their text (tests and selections
  start from `firstChild`), and an `{#if}` inside the `<p>` would put an empty node first.
- `text` is the cell-text function (`fieldText as text`): never name a snippet `text`.
- Who says the row (UI-4): `named` is the speaker's dot colour where the row names its speaker (Review's
  `whoShown`, the same rows Write names), else null; the narrator is never named, nor anyone in a script with one voice.
- `fixed` (RF-1b): changed since this round's send while the tabs take turns, tagged "Changed during review".
- Its right-click menu (IM-3): Play from here, Comment on this row, Copy link to this row (`lib/rowlink.svelte.md`).
  `ringed`: a link to this row opened the script; the ring is Review's to take away.

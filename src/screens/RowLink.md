# `src/screens/RowLink.svelte`

Words pasted from a row into a comment or reply (RL-1, Kiva's picks 2026-12-18: words in the sentence; hover shows the
row, a click goes there; mock-up https://claude.ai/artifact/P2guGKsxkuo6y2n9DkjwUG): the words, dotted-underlined, with
"· row 3" after them. Resting on them, or reaching them with Tab, shows the row's three columns with the words marked;
a click takes Write (or Review) to the row (`onrow`, the same jump as CM-7's quote button).

- **Used by:** `NoteText.svelte`. Uses `lib/replyquote.ts` (`RowPeek`). **Tests:** `tests/unit/replyquote.test.ts`,
  `tests/e2e/comments.spec.ts` (RL-1).
- **Tour:** none.

## Rules and pitfalls

- The hover card is Bits UI's `LinkPreview` (MIT, already used for menus and tooltips): its delays, placement and
  focus handling are the library's. Its content is drawn at the end of `<body>`, so its styles are `:global(.row-peek)`,
  at `--z-pop`.
- The click stops there (`stopPropagation`), so it doesn't also pick the card.
- `peek` null: the row is no longer in the script; the words stay, grey, with a title saying so.

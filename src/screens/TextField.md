# `src/screens/TextField.svelte`

A Write cell (Dialogue, On screen) with formatting (mock-up 8): while typing you see the marks; elsewhere they
show as formatting. Selecting text shows a toolbar: Bold, Italic, Underline, Strikethrough, Link, Equation, Clear.
Ctrl+B, I, U and K work too.

With `lists` (the planning panel, AP-24) it also shows Bulleted list, Numbered list and Tick box buttons above the
box at all times and shows the marks as • ☐ ☑. In every field (AP-29) Enter carries a list on or splits a list line,
Backspace just after a mark takes it off, and numbered lists renumber after every change.

With `equations` (Write's Dialogue and On screen, EQ-1) a strip shows under the box while it is typed in
(`EquationStrip.svelte`): the equation the caret is in, in MathLive's field or as a live preview, or ∑ Equation.

- **Used by:** `WriteRow.svelte`, `Planning.svelte`, `HelperEquations.svelte`. Uses `lib/caret.ts`, `lib/quotefollow.ts`, `lib/spell.svelte.ts`, `screens/SpellMenu.svelte`. **Tests:** `tests/e2e/format.spec.ts`, `tests/e2e/editor.spec.ts`,
  `tests/e2e/lists.spec.ts`, `tests/e2e/spell.spec.ts`, `tests/e2e/comments.spec.ts` (CM-4).
- **Tour:** none.

## Rules and pitfalls

- The text box is always there (tests and screen readers use it); when not focused it is see-through, with the
  formatted text over it (`pointer-events: none`, `aria-hidden`), so a click still lands in the box. Links in it
  are not clickable in Write; they are in Review.
- Changes go through `document.execCommand('insertText')`, so the browser's Ctrl+Z undoes them where it is used (the
  planning panel). In Write, Ctrl+Z is Write's own (`lib/steps.ts`); a formatting button or key calls `oninput(true)`
  (`apart`), so it is a step of its own there, not part of the typing.
- The toolbar sits just above the selected words, from where they start (UX-7, board 73; it used to sit above the
  field's top, off the window when that was under the column names). `lib/caret.ts` finds where a place in the text is
  drawn (a hidden copy of the box). With no room above, under Write's column names or the top bar (`--bar-h`), it goes
  just below the words; it slides in to stay inside the window. Placed on every selection change (`look`) and when
  it first shows (its size is only known then).
- Toolbar buttons keep the focus (`mousedown` prevented), or the selection would be lost before the click.
- Pasting two or more paragraphs calls `onparagraphs` instead of pasting (only Dialogue passes it, AP-13).
- A link wraps the selection and selects `https://`, ready to type the address over (no browser dialog).
- Renumbering runs after the input, as a second typed change, and never after Ctrl+Z or Ctrl+Y (`historyUndo`,
  `historyRedo`): otherwise undoing it would renumber again and Ctrl+Z could never go back past it. So Ctrl+Z takes
  two presses after a delete: numbers first, then the line.
- `put` types over only the stretch that differs (`changed`), not the whole box, so the box doesn't jump.
- `value` is read back from the box at the start of `input`, so renumbering never works on a stale copy.
- Cite (AP-8, with `cite`): a toolbar button opens `CitePicker.svelte` under the selection; the tag goes after the
  selected words, its own Ctrl+Z step (`apart`). The caret in a tag (nothing selected) shows `CiteCard.svelte` under
  the field, with Change source and Remove citation. The picker takes the focus, so `citing` keeps where the tag goes.
- `locked` (YT-1c): the box is `readonly` and the formatting keys, the toolbar, the citation card and the paste
  into rows do nothing. `put` must never run on a read-only box: `execCommand` fails there and it would write
  `value` itself.
- Equations (EQ-1): `eq` is which equation the caret is in, by its number, worked out in `look` (also on focus and
  after every input) and kept while the strip has the focus: MathLive's field writes the text box whole, which loses
  the box's own caret. A click on a drawn equation, the box not yet focused, is caught on `mousedown` (the drawn text
  takes no clicks) and puts the caret in that equation.
- Spell check (SP-1, lib/spell.md): checked 250 ms after typing stops, only while the box is typed in, and drawn as a
  see-through copy of the box's raw text over it (`.squiggles`, the same font and wrapping) with the misspelled
  words underlined. A click on an underlined word as drawn (hit-tested on `.miss`, not the caret: a click past the
  end of a line would put the caret at the word's end), not the one that first puts the caret in (`wasFocused`),
  opens `SpellMenu.svelte` after 250 ms, so a double-click still just selects the word. That click goes no further
  (WriteRow's quote click). While the card is open the field keeps its typing look (`fixing`); after it the focus
  comes back to the box (a click elsewhere only closes the card: Bits UI holds the page's pointer while it is open). A fix goes in through `put`, only if the word
  is still where it was. `spellcheck="false"` only once ours has answered (`spell.ready`).
- While words are selected (and the caret is in no equation) the strip, ∑ Equation alone, is hidden: it sat on the
  toolbar's Bold, and the toolbar has its own Equation (KP-112).
- A new equation from ∑ Equation goes after any selected words (never over them), gets a space before it when stuck
  to a word, and is its own Ctrl+Z step (`apart`). What MathLive gives back goes through `noDollars`.
- `quotes` (CM-4, Write): the open comments' quoted words. While the box is typed in the full highlight is hidden with
  the formatted text, so `.quotes` draws them faint over the box (like `.squiggles`), found on focus and moved with
  every change of `value` (`lib/quotefollow.ts`), whatever made it.

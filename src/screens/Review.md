# `src/screens/Review.svelte`

The Review screen (mock-up 4): the script to read, and open comments beside it. Select text in a cell (the box opens
on it at once, RV-31), or use Comment on a row, to write a comment, or select text to suggest a change; reply, resolve and reopen comments; accept or reject
suggestions, with Undo. Edit and Delete your own (RV-7, mock-up 24). The comments beside the script (the new comment
box, the cards, On hold, Resolved, sorting) are `ReviewComments.svelte` (AP-42); the cards are `CommentCard.svelte`,
shared with Write's Comments tab (RV-13). Approve / Send back (RV-3) are in `Header.svelte`.

- **Used by:** `Editor.svelte` (the Write · Review · History switch). **Tests:** `tests/e2e/review.spec.ts`, `play.spec.ts` (AU-9).
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- DR-2: `drawn` (from the Editor) opens a new comment's box on its row, "on the timeline", once the comments are
  there, and `onDrawn` says it was taken, so it opens once.
- A long script draws only the rows near the screen (AR-1), with Write's own row window (lib/rowwindow.md): one row
  is `ReviewRow.svelte`, a far one an empty `.far-row` box. Never look a row's cells up and expect them there: find
  the row or its box with `rowEl(id)` and bring it with `bring` or `reveal`, which draw a box first.
- Quotes and drafts' words are marked by Write's own helper (lib/quotemarks.md), one `QuoteMarks` each, kept per
  cell: `now()` when the comments or what draws the cells changes, `paint()` when only the card picked or the open
  draft does, `soon(100)` when rows were drawn (`shown`, from `ReviewRow`). Never a second effect that finds every
  quote again: on 300 rows that made each key in the comment box repaint the page.

- What's changed (RV-4, mock-up 28): rows changed since `reviewedAt` (the last Sent back or Approved, from
  `Editor.svelte`) get `.changed` and a "Changed"/"New" tag; removed rows a grey line after the row they followed.
  Always on (RM-2 took away its tick, and Settings' line): "Show edits" is kept per computer (`review-edits`),
  "Only changed" is not, and folds only while its tick shows (an approval starts the marks again). Show the edits puts the old text in its own element above the cell, never inside it,
  so quotes and highlights still match the cell. The highlights effect reruns on each toggle (the cells are redrawn).
- Read only: editing happens in Write. Comments come from `Editor.svelte`, which reloads them every 5 s.
- A selection counts only if it starts and ends inside one cell (`mouseup` on the cell, `selecting`, through
  `lib/selecting.ts`). It opens the box at once (RV-31, replacing RV-22's Comment button), a double-click's word too;
  a mouseup that selects nothing calls `dismiss`, which puts away a blank box. Your drafts (RV-32, `lib/drafts.ts`)
  live here (`drafts`, `openDraft`, bound to ReviewComments): read from the browser on mount, kept 0.3 s after a
  change and on leaving, emptied on `FORGOTTEN`. Their words are marked `comment-draft` (the open one) and `draft`
  (folded, `app.css`); a plain click on a folded draft's words goes back to it, ahead of a comment's (RV-29). A click on a quote (RV-29) is a mouseup
  with nothing selected, so it does both.
- Images & files shows names, as Write does, so a quote there is of the name.
- Cells show formatting (`lib/format.ts`), so a quote is of the text as it reads, marks taken out. Quotes are
  marked with CSS highlights (`CSS.highlights`, Chrome and Edge), not by changing the page; tests read them there.
  Each writer's in their own colour once they picked one (ME-2, lib/markcolours.md: `comment-c…`), else `comment`;
  where two share words the newest is drawn, the card picked above all. Write marks its comments the same way.
  Their colours are in `app.css`, shared with Write (RV-13).
- Accepting goes through `Editor.svelte` (`onApply`): the quote is replaced in Write's text, then saved as usual. It
  only works if the quote is there as typed (not across formatting marks); otherwise a message, nothing changed.
- A section's read time (AP-12) sits at the right of its title, as in Write.
- Folded columns (RV-23, board 60): `shut` (a `Folds`, `review-folded`), apart from Write's; headings are
  `FoldHeads.svelte`. `folds` is a different thing (Only changed rows). The grid's columns are set on each row, the
  heading and removed rows (`grid`), not in the CSS. Picking a card (`pick`, through `bind:active`) opens the column
  of its quote; a whole-row comment opens nothing.
- The top is one strip (RM-2, Kiva's Go 2026-12-23, mock-up https://claude.ai/artifact/Lk7KkLNHDfcA3t1A7tQdqV),
  shown only when there is a note or a change: the note sent for review (RV-8, `sent`, read by `Editor.svelte` from
  History while the script is in review) as one line cut short, "more" reading it whole (`whole`; `cut` is measured
  by `cutShort`, an attach that runs again when `whole` changes, so "more" is back after "less"); Hide folds it to a
  "Sam's note" button until Review is left; then What's changed's count ("since Ana", who did what and when in its
  title), Only changed and Show edits, only when rows changed. "Select any text to comment…" is no longer a line on
  the page: it is the `review-select` helper's one-time card (lib/intros.ts), ended by selecting words (`used`).
  At 1280x800 in the example row 1 went from 465 px down to 302 (the example's bar and the top bar are 151 of it).
- Takes and Play the script (AU-9, board 36): only to listen. The take line is `Take.svelte` with no `onCurrent` or
  `onDrop` (no × on Outdated, no delete); no mic. The Editor's `Player` and `VoiceOver` are shared with Write, so
  Play carries on across the switch. The number button is `.playfrom`, not `.from`: `.sent .from` is the note's line.
  The row carries `data-play` for the page to follow it, and `data-row` for the row window; a cell is `data-row` with `data-field`.
- Flagged rows (AP-9) show their note under the row, with no buttons: flags are set and cleared in Write.
- Changed since you last looked (RV-15): with no `reviewedAt` the Editor passes `visit`, and its marks are drawn as
  RV-4's (`marks`), plus who and ✓ Seen under the tag. Show the edits then follows the Editor's bar (`edits`), not
  Review's own tick. The bar itself is the Editor's (`VisitBar.svelte`), so the RV-4 bar and it never show together.
- A click on a comment's highlighted words (RV-29, `lib/quotehit.md`) goes to its card: `quotes.under` gives the marks under
  the mouse; `lit` is every card on the clicked words, `active` the one gone to
  (`ReviewComments`' `show` scrolls and flashes it). `pick` (a card picked there) clears `lit`. The hand is
  `.quoted`, set by `mousemove`, so it is `:global` in the style.
- The comment box is opened through `ReviewComments`' `start` (a row's Comment, or words selected);
  `active` is bound both ways, since a card picked there brightens its quote here. The open comments for the
  highlights are worked out here from `notes` too (leaving out deleted, resolved and held ones, except
  a held one whose card is picked: `markedOf`, KP-123), not taken from it.
- The storyboard timeline (SB-1) comes after the rows, read only (`Timeline.svelte` with `readOnly`): a click on a
  block opens a comment on its row "on the timeline" (`on: 'timeline'` in the note).
- The review note and each row grow in (`in:grow`, issue #214): a row only when it's shown again (Only changed rows
  off), since transitions are local. Never `out:` (see `lib/slide.md`).
- A take's ▶ plays through the player (`playOnly`, AU-13), and a click on a row outside its buttons, with no words
  selected, puts the playhead on it (`pickLine`); paused on a row, its number shows ▶ "Carry on at row n".
- Starting Play clears `active` (#186), so the picked card's row and the playing row are never lit together.
- Citations (AP-8): drawn as in Write; a click on a mark shows its card (no buttons), closed by Esc, a scroll or a
  click elsewhere. Files' credits aren't drawn here (the files cell shows only names).
- `ringed` (IM-3): the row a link to one row opened at. Editor brings it to the screen; Review turns Only changed
  rows off so it shows, and calls `onUnring` at the next pointer press anywhere (Kiva's pick: until you click).

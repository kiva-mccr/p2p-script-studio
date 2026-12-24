# `src/screens/CommentCard.svelte`

One comment or suggestion with its replies, as a card: reply, resolve and reopen, accept or reject with Undo, and edit
or delete your own (RV-7), with files (RV-11). Taken out of Review for Write's Comments tab (RV-13), so both show
the same card.

- **Used by:** `Review.svelte`, `Comments.svelte`. **Tests:** `tests/e2e/review.spec.ts`, `attach.spec.ts`, `comments.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Reply puts the cursor in its box (KP-94): without it, typed keys went to the page and Space there plays the script,
  which then scrolled to follow the playing row. A reply restored after a dock move (lib/typed.md) doesn't take it.
- A hand-resolved comment (CM-3) shows how its line changed through `LineChange.svelte`; a
  whole-row one (CM-12) how each column of its row changed, the same way.
- Anything shown with `{@html toHtml(…)}` needs `use:math={text}` (lib/format.ts) on the same element, or an equation
  shows as its code (KP-21: the suggestion's Why).

- A comment's and a reply's words are shown formatted (`NoteText`, LM-3), the reason in one line (`toHtml`); the
  reply box and the edit box of a comment or reply are live Markdown (`MarkdownBox`), Esc cancelling an edit. A
  suggestion's new words stay a plain textarea: they are the script's words.
- It writes nothing itself: every change is a note through `onAdd`; an accept or Undo changes Write's text through
  `onApply` first (false: the words changed, nothing written).
- The lists are the parent's: `onDecided` keeps a decided one in place with Undo (`recent`), `onGone` keeps a
  deleted one as "… deleted. Undo". With `undoResolve` (Write) Resolve does the same; Review moves it to Resolved.
- Carries `data-id` (the comment's id): Approve's list (RV-5) and the Comments tab find a card by it.
- Reply and edit boxes are each card's own, so two cards can have a box open at once. In a long list a card far
  from the view is not in the page (AR-1b, `lib/cardwindow.md`), and what a card keeps in itself would go with it:
  `held` there keeps a card with a `form`, a `.busy` button or something `aria-expanded="true"` drawn. A new thing
  kept in the card must show in `held` too.
- A card that leaves the page with a reply or edit box open (the Comments tab moved to the other side, its side
  folded) keeps its words and files in `lib/typed.ts` as they are typed, and the next card for that comment opens the box with them
  (DK-3). A new box kept in the card goes in `Typed` too.
- Edit and Delete show only on `me`'s own while open. While its own edit box is open its other actions are hidden.
- `use` (Write only, RV-12) passes "Use in script" to its files and its replies' files, naming who it came from.
- A click anywhere on it calls `onActivate` (marks it, and in Write goes to its row), buttons included.
- On hold (RV-19): Put on hold on open comments and undecided suggestions writes `hold`, then `onHeld` (the parent
  keeps it with Undo). A held card (not `recent`) is dashed, says who and when, and has Take off hold (a `reopen`)
  and Reply. `t.back` shows "Back from hold · put on hold by …".
- Resolved by a save (RV-24, `t.gone`): the deleted row's words or the old and new words, struck, and "Resolved when
  Sam deleted the row" / "Resolved when the words were replaced" beside Reopen. A resolved suggestion shows no
  Accept or Reject.
- A suggestion's reason (`text`, RV-27) is a button, folded to one line with an ellipsis until clicked (`aria-expanded`);
  Edit changes only the new words, not the reason. Its text is `width: 0; flex: 1` (AR-1d): a nowrap line with a
  width of its own becomes the comments column's least width and pushes the column under the script.
- `active` is a solid blue outline, ring and tint (RV-20): a pale border alone was too hard to see.
- Every button that writes goes through `add(what, …)` (AP-75): `busy` names the one being written, which shows a
  spinner and "Resolving…" (the `act` snippet), and every button on the card is disabled meanwhile, so a slow drive
  can't take a second click. A new button that writes uses `add` too.
- HI-4d: a comment that came into this branch with a join shows a small "from Shorter cut" chip under its first
  line (`t.comment.from`, set by `notesIn`); the name is in `data-hide`.
- The card's right-click menu is `cardActs` (AR-7b, lib/acts.md): the buttons its state shows now and no others
  (menus.spec.ts compares the two); nothing while it is busy, being edited or replied to. A new button goes in both.
- WL-1: `lesson` draws a bookmark before the time (the ⋯ helper, HP-1, sits in the top right corner, so not after it);
  a plain bookmark opens the Editor's "Save as a lesson" window (`asking`, lib/lessons.svelte.ts), a saved one has a
  + and opens the page where a Wiki can (`aria-disabled` in Review). Both are on `cardActs`, after a line.
- The author's dot (ME-1, `PersonDot`) sits before their name, a smaller one on each reply. Names arrive already
  as the person's of today (lib/renamed.md), so `mine` needs no earlier names.
- `leaving` (CM-2, Write): faded in place, all but the line with the old and new words it will be resolved with.
- `quote` and `onRow` (CM-7): the reply and edit boxes turn words pasted from the script into a quote of their row;
  a quote's row button calls `onRow`.
- The header is "Sam · row 3" on one line (Kiva 12-22): no "commented" or "suggested", since the card itself shows
  which (the article's label still says it). Too narrow, `.head` cuts the end with … and its `title` shows it whole.
  History's comment line does the same.

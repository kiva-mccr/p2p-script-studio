# `src/lib/replyquote.ts`

Quoting the script in a reply (CM-7, issue #786, the user's pick A): words copied from a row and pasted into a reply
or a comment's box go in as a quote with a link to their row and column. One Ctrl+Z turns it back into the plain
words (lib/livemd.ts `onPaste`). NoteText draws the quote, and its last line takes Write to the row.

- **Used by:** `screens/Comments.svelte`, `screens/ReviewComments.svelte` (via CommentCard's reply box),
  `screens/NoteText.svelte`. **Tests:** `tests/unit/replyquote.test.ts`, `tests/e2e/comments.spec.ts` (CM-7).

## Rules and pitfalls

- The words are looked for as each cell reads (marks out), the first match in the rows' order; fewer than 3
  characters are never taken for a quote. Words from anywhere else paste as they are.
- The link names the row by its id (`#row/<id>`), so it still finds the row after rows move; the number in its
  label is the one it had when pasted. It is not a web link: only NoteText makes it a button, and only where the
  list can show a row (Write's Comments, Review).

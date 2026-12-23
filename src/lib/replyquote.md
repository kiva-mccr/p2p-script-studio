# `src/lib/replyquote.ts`

Quoting the script in a reply (CM-7, issue #786, the user's pick A): words copied from a row and pasted into a reply
or a comment's box go in as a quote with a link to their row and column. One Ctrl+Z turns it back into the plain
words (lib/livemd.ts `onPaste`). NoteText draws the quote, and its last line takes Write to the row.

RL-1 (Kiva's picks 2026-12-18, mock-up https://claude.ai/artifact/P2guGKsxkuo6y2n9DkjwUG): words from one line go in
as the words themselves, a link in the sentence, `[the words](#row/k3f9a)` (`linkFor`); words over several lines keep
CM-7's quote. This works in a new comment's box too. NoteText cuts a line into words and links (`rowLinkParts`) and
draws each link with `screens/RowLink.svelte`; `peekAt` is what its hover card shows; `linkWords` gives the plain
words for a one-line view (the script list's Replies to you, History's comment under a change, Approve's Still
open); `flatQuotes` takes a quote's `>` marks off for such a line (KP-100, History).

- **Used by:** `screens/Comments.svelte`, `screens/ReviewComments.svelte` (the new comment's box, and CommentCard's
  reply and edit boxes), `screens/NoteText.svelte`, `screens/RowLink.svelte`, `screens/ListReplies.svelte`, `screens/History.svelte`, `screens/Header.svelte`. **Tests:** `tests/unit/replyquote.test.ts`, `tests/e2e/comments.spec.ts` (CM-7).

## Rules and pitfalls

- The words are looked for as each cell reads (marks out), the first match in the rows' order; fewer than 3
  characters are never taken for a quote. Words from anywhere else paste as they are.
- The link names the row by its id (`#row/<id>`), so it still finds the row after rows move; the number in its
  label is the one it had when pasted. It is not a web link: only NoteText makes it a button, and only where the
  list can show a row (Write's Comments, Review).
- A row link's words are kept as pasted, with only `\`, `[` and `]` escaped; they are drawn as plain text (never
  through `toHtml`), so a `*` in them shows as a `*`. A row no longer in the script leaves them grey (RowLink).
- `toHtml` (lib/format.ts) links only `http(s)://`: a `#row/` link drawn anywhere else shows its Markdown, so a new
  place that shows a comment's text uses NoteText, or `linkWords` for one line.

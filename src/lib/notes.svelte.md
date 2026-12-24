# `src/lib/notes.svelte.ts`

An open script's comments and flags, out of `Editor.svelte` (CR-6): a `Notes` holds the notes read from
`.studio/comments/` (`list`), their threads (`threads`, `open`, `held`), the flagged rows (`flagged`) and writes new
ones (`add`, `flag`). Reading and writing the files is `lib/comments.ts`.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/unit/notes.test.ts`, `tests/e2e/comments.spec.ts`,
  `review.spec.ts`, `flags.spec.ts`.

## Rules and pitfalls

- `refresh` replaces `list` only when a note came or went, so Review isn't redrawn at every check; a failed read
  keeps what is there. `load` (on opening) gives [] instead.
- `add` puts the note on the screen without listing the folder again (slow on a far drive); the check brings
  others' notes. It is dropped if another script was opened meanwhile (`dir` changed).
- `ends` (sends for review and official versions, RV-19) is set by the Editor when it reads History for Review.
- `saved` is the saver's hook (`file.saved`, RV-24): a save that deleted or replaced what a comment is on resolves
  it; one that brings it back reopens it (lib/autoresolve.ts).
- CM-3: `add` writes a comment's `line` (its cell's saved text) and, on a hand Resolve (a `resolve` with no `why`) of
  a comment that has one, `was` and `now`. Both read the open script (`#cell`); a row not in it writes nothing extra.
  Only comments on words keep a line: a whole-row or timeline comment names no one cell. A comment that came in with
  a join (`from`) writes no change: its line is its own branch's, and comparing it with this branch's would show
  the branches' differences as edits.
- CM-12: a whole-row comment keeps `cells` (its row's speaker and three columns) instead, and its hand Resolve writes
  `changed`, only the columns that changed. A timeline comment keeps neither.
- `flag` hands its Ctrl+Z step to the caller (`file.steps.act`), only when the flag really changed.
- HI-4d: `list` is what the open branch shows (`notesIn`), so the threads, counts, bubbles and auto-resolve all
  keep to it. `add` writes `branch` on a comment or suggestion made in a named branch, and on every flag or unflag (`''` on
  script.md). A save that replaces the
  words of a comment that came along with a join (or deletes its row) writes an `unfollow`, not a resolve: it
  leaves this branch and stays as it was in its own, where the words still are.
- `add`'s third argument (PL-1c) writes the note in another name: only a plugin's suggestion uses it
  ("<plugin> (plugin)"), so it can't pass for a person's.
- Words typed over in the cell still being typed in (CM-2, lib/typingcell.md) aren't resolved by a save: `left`
  resolves them when the cell is left, comparing its text then with its text when typing started. Words typed back
  before leaving resolve nothing.
- CM-9 (#778): `add` writes no comment or suggestion that is the same (`sameKey`) as an open card's words now, when
  the card or one of its twins was written within TWIN_GAP (10 minutes): a draft sent twice, a retry. The same words
  later, or after the card was edited, are a new comment (KP-60: compared as first written and with no time limit, a
  new comment cleared the box and was never written). threads() agrees: a note doesn't join a card as its twin once
  the card was edited (lib/comments.ts `twinsTogether`), or the newer twin would lead and hide the edit. On hold, or
  with attached files, it writes. A delete or undelete is
  written for the card's `twins` too, theirs first and the card's last, so a failure part way leaves the card as it
  was and a deleted card doesn't bring a twin back.

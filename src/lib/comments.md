# `src/lib/comments.ts`

Review: comments, replies and resolving, one JSON file each in `.studio/comments/` (docs/studio-folder.md),
written once and never changed. Also gathers them into threads, and marks a comment's quote in its cell. Flags on
rows (AP-9) are kept here too (`flag`, `unflag`; `flags()` says which rows are flagged).

- `fieldText` is what a cell shows (files by their names); `quoteGone` says a quote is no longer in its field
  ("on text that has since changed"), through `plain` (needs the page, so no unit test).
- **Used by:** `screens/Editor.svelte`, `screens/Review.svelte`, `screens/ReviewComments.svelte`, `screens/Comments.svelte`, `screens/CommentCard.svelte`, `lib/forme.ts`. **Tests:** `tests/unit/comments.test.ts`, `tests/unit/checkreads.test.ts`, `tests/e2e/comments.spec.ts` (PF-9),
  `tests/e2e/review.spec.ts`, `tests/unit/addnote.test.ts` (PF-20).

## Rules and pitfalls

- Notes not read before are opened eight at a time (PF-10, `lib/atonce.ts`), then placed in name order, so the
  answer never depends on which read finished first.
- Resolve and reopen are new files about a comment; the newest counts. `when` keeps milliseconds, because a
  resolve and a reopen in the same second came out in a random order (bug found while building). File names keep
  seconds, like versions.
- `by` on a thread is who resolved, accepted or rejected it (History shows it, RV-6); a reopen clears it.
- A suggestion's optional `text` is its reason ("Why", RV-27); an edit of a suggestion sends only `replace`, so it keeps it.
- Suggestions (`replace`) are threads too: the newest accept, reject or reopen about one decides it.
- A comment on a whole row has an empty `quote` (and `field` "dialogue").
- A quote is marked where it is first found in the cell; one no longer there is "on text that has since changed".
- A file that can't be read (half-synced) is skipped.
- Edit, delete and undelete (RV-7) count only when `who` is the author's. `threads()` returns copies with the
  newest text and `edited` (the time of the last edit); deleted ones are left out unless `withDeleted` (Review's
  Undo). `edited` and `deleted` are worked out, never written to a file.
- A comment's files pass `usable` as they are saved (FT-2, lib/usable.md): a HEIC is kept as a JPEG.
- Files on comments (RV-11): `addNote(dir, entry, now, attach)` copies the new files into
  `.studio/files/<note id>/` before writing the note, so a note never names a file that isn't there, and appends
  them to `entry.files`. Two with the same name in one note become "image.png" and "image 2.png" (pasted screenshots
  are all "image.png"). An edit's `files` is the whole new list; an edit without `files` keeps them. Files are never
  deleted. Note `safeName` strips leading dots, so the extension is cleaned separately.
- A `resolve` written by a save (RV-24, lib/autoresolve.md) carries `why` and what was there; `threads()` hands it
  over as `gone` while it is the newest about the comment. One for a deleted row also sets `after`, which a reopen
  keeps, so the reopened card stays where the row was in line order.
- A comment keeps `line`, its cell when made (CM-3, written by lib/notes.svelte.ts); a resolve with `was`/`now` and no
  `why` is a hand Resolve of one: `threads()` hands it over as `change` (a reopen clears it), only when they are
  strings (a hand-made file can hold anything; `wordChanges` on a number would break the panel). `gone` stays only for
  resolves with a `why`.
- A whole-row comment keeps `cells` (CM-12, lib/rowchange.md: speaker and the three columns); a hand Resolve of one writes
  `changed`, handed over as `rowChange` (`columnChanges`) in the row's order, only known columns and pairs of strings.
- `done` is when the newest resolve, accept or reject was written (a reopen clears it): Resolved is sorted by it (RV-25).
- On hold (RV-19): `hold` sets `held` (who, when); any later resolve, reopen or decision ends it, a reply doesn't.
  `threads(notes, withDeleted, ends)` ends a hold made before one of `ends` (sends for review and official versions,
  `holdEnds` in `lib/history.ts`), and marks the thread `back` with who had held it. Nothing is written when it
  comes back. Callers without `ends` see every hold as still on.
- `markedOf(threads, picked)` is whose words Write and Review mark: the open ones, and the card picked when it is on hold
  or set aside. With only the open ones, a held card went to its row and nothing there was lit (KP-123).
- Flags: the newest `flag` or `unflag` about a row wins, by `when` (file names keep only seconds, so a flag and its
  note written in the same second sort at random by name; a test caught this). Flags are not threads.
- `listNotes` keeps what it read per script folder (in memory, by file name) and opens only new names (PF-1): notes
  are never changed. A file that can't be read yet isn't kept, so it is read again next time.
- Notes are kept in this browser too (PF-9, IndexedDB `p2p-script-studio-comments`, through `browserStore` in
  `lib/versioncache.ts`), keyed by script folder and file name (`nameKey`), so a later visit (and the list's flags)
  opens only new files. A file that isn't a note is kept as null, so it isn't opened again either.
- A save answers once its note's file is written (PF-20): the caller adds the returned note with `withNote` (in
  place by file name) instead of calling `listNotes` again, and `announce` runs after, not awaited (it never throws).
  `listNotes` adds notes this tab wrote (`written`) that its listing doesn't show yet, read after its awaits, so a
  check that started before the write, or a drive slow to list a new file, never drops one; they are forgotten once
  a listing shows them. Keep `withNote`'s order the same as the file names' (both from `fileName`).
- Branches (HI-4d): a comment or suggestion made in a named branch carries `branch` (its id); script.md's carry
  none, as before. `notesIn(notes, branch)` is what a branch shows: its own, plus the ones a `follow` note brought
  in with a join (the newest `follow`/`unfollow` about one into that branch counts), as copies with `from` (never
  the cached note itself: notes are shared by every reader). Replies and the rest go where their comment goes.
  A script whose notes name no branch but script.md (`''`) gets the same array back, so nothing is redrawn.
- Flags in branches (2026-12-11): a `flag` or `unflag` always names its branch, `''` for script.md, so one that
  names none is from before and stays every branch's (`notesIn` keeps it everywhere). A `follow` about a flag brings
  it into another branch like a comment (lib/comealong.ts). `flagNotes` is the newest flag or unflag per row.
  `threads()` skips `follow` and `unfollow`: they say where a comment shows, and must never end a hold.
- #780: a `follow` with `aside` (a closed branch's other open comments, lib/comealong.md) makes the copy `aside`, and
  `threads()` puts the closed branch's name in `Thread.aside`. Such a thread is shown, folded (SetAside.svelte), but
  never counted: every count of open threads goes through `isOpen` (not resolved, not on hold, not aside). A later
  plain `follow` about it into the same branch takes the `aside` off, and an `aside` one puts it back on.
- Two `listNotes` of one folder at once (fixed 2026-12-10, was found 2026-12-09): the faster one clears `written`
  first, so the slower one, whose listing predates the write, also takes every note `read` gained since it started
  (notes are never removed). Only names learnt meanwhile are added, so a file deleted from the folder still drops out
  (`checkreads.test.ts`). Test: `addnote.test.ts`, "the listNotes race".
- `listNotes` gives each note under the name its writer has now (ME-1, lib/renamed.md); the caches keep it as
  written. An edit under a new name still counts as its author's.
- The same comment written twice (CM-9, issue #778): `threads()` shows comments with the same `sameKey` (kind,
  person, branch, cell, words, text as first written, new words, files by name and size: every pasted screenshot is
  "image.png") as one card, if each was written within 10 minutes of the one before and before any was resolved;
  the same words later (a second typo) or after a resolve or an edit of the first (KP-60) are a card of their own. The twin whose state changed last
  (resolve, reopen, decision, hold, or else its writing) leads, so a resolve of the card is one file and old ones
  resolved one by one stay resolved. `twins` are the others in the lead's state (for a deleted lead, only those
  deleted within a minute of it), so Undo never brings back one deleted long before. A note's id shows once even if a drive lists its file twice. Nothing is deleted or rewritten.
- `addNote`: a write that throws but whose file reads back whole counts as written (a far drive can fail the close
  after the file is there); else the person tried again and the comment was there twice (CM-9).

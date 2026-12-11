# `src/lib/records.ts`

The one record store for `.studio/` (CR-8, the plan agreed 2026-12-09; docs/studio-folder.md). A `shelf` is one
folder of small files, each written once under a new name and never changed: its folder, what a whole record looks
like (`whole`), how it is written (`text`: indented JSON by default, `line` for one line), and whether a write is
tried again quietly (`patient`). The shelf finds the folder, lists the finished records in name order, reads one
(null while half-written, still syncing, gone or not of its kind), reads many eight at a time, writes and removes.

- **Shelves:** versions (lib/history.ts), chapters (lib/chapters.ts, listing only: packed files are read and written
  there), comments (lib/comments.ts), changes and the keeper's folded notes (lib/changefiles.ts), editing
  (lib/editing.ts), notes (lib/backnotes.ts), summary (lib/summary.ts), and in the picked folder's `.studio/`: people
  (lib/people.ts) and news (lib/news.ts).
  **Tests:** `tests/unit/records.test.ts`, `tests/unit/studiofolder.test.ts` (every kind of file, byte for byte against
  `tests/fixtures/studio-folder.json`, made by the app before the store), and every browser test that saves.

## Rules and pitfalls

- Names and contents are each folder's own and stay byte for byte: the golden file was made before the store and
  must not be remade for a refactor. A real change of format goes in docs/studio-folder.md first.
- Each module still names its files, decides which record counts (newest by name or by `when`), keeps what it has
  read (versions and comments in the browser) and writes its news note (`announce`): the shelf only moves records.
- A listing ends with `.json` (or the shelf's `ending`): a file being written shows as `name.crswap` and is skipped.
- Not on a shelf, on purpose: `News`' own listing must tell a folder it can't read (look at everything) from one not
  made yet; the script list's fingerprint lists every name in `versions/` and `comments/` as it always has, since a
  different fingerprint would make other computers' summaries stop matching; comment attachments (`files/`) are
  people's files, not records.
- `tests/unit/records.test.ts` fails a new `studioFolder(` in lib/ outside this file: a new `.studio/` folder is a shelf.

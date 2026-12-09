# `src/lib/shown.ts`

The row as shown (CR-2): the one door between a row as typed and anything that shows, reads aloud, counts, times or
exports it. `shown(row)` gives `said` / `seen` (dialogue and On screen without marks or citations), `saidMarked` /
`seenMarked` (formatting kept, citations out) and `files` (each Files line read once: `ref`, `edit`, `credit`,
`timeline`). `plain(text)` and `marked(text)` do the same for a text that isn't a row's (a take's words). `editOf(row,
path)` is a video's edit in that row. The page's HTML is still `toHtml` (lib/format.ts), which has its own escaping.

- **Used by:** the exports (`fountain`, `fdx`, `editxml`, `caption`/`videotext`), `assets`, `readtime`, `timeline`,
  `voice`, `Teleprompter`. **Tests:** `tests/unit/shown.test.ts`, and the exports' own tests unchanged.

## Rules and pitfalls

- New code that shows, reads aloud, counts, times or exports a row's text or files goes through here, never
  `clearMarks`/`uncite` or a Files line reader of its own. `shown.test.ts` lists the files allowed to: a new one fails.
  Editors of a Files line (FilesCell, Assets' finders, copy edits) and the screens still to move are on that list;
  CR-2's later parts take the screens off it.
- `shown` is kept with the row (CR-3, lib/rowmemo.md) and shared: never change what comes back.
- A row passed in must have all three columns (`blankRow()` in tests): a bare `{ files }` throws.
- The exports keep their own Files lines as written (the line, not its parts): only text cleaning and edits moved.

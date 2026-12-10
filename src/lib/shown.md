# `src/lib/shown.ts`

The row as shown (CR-2): the one door between a row as typed and anything that shows, reads aloud, counts, times or
exports it. `shown(row)` gives `said` / `seen` (dialogue and On screen without marks or citations), `saidMarked` /
`seenMarked` (formatting kept, citations out) and `files` (each Files line read once: `ref`, `edit`, `credit`,
`timeline`). `plain(text)` and `marked(text)` do the same for a text that isn't a row's (a take's words). `editOf(row,
path)` is a video's edit in that row. `shownFiles(lines)` reads Files lines that aren't a row's (History's change text), and
`filesNotIn` gives the files one list has and another hasn't, by path (History's previews). The page's HTML is still `toHtml` (lib/format.ts), which has its own escaping.

- **Used by:** the exports (`exported`, which walks the script for all of them, AR-3; `editxml`, `caption`/`videotext`), `assets`, `readtime`, `timeline`,
  `voice`, `Teleprompter`, `Print`, `Timeline` (the preview's edit), `comments` (a Files quote), `Review`'s rows and `History` (the files' previews, `FilePreviews`), `folder` (copies). **Tests:** `tests/unit/shown.test.ts`, and the exports' own tests unchanged.

## Rules and pitfalls

- New code that shows, reads aloud, counts, times or exports a row's text or files goes through here, never
  `clearMarks`/`uncite` or a Files line reader of its own. `shown.test.ts` lists the files allowed to: a new one fails.
  Only code that changes Files lines (FilesCell, Assets' finders, the collage order, edited copies) or searches their
  raw text (Find) is on that list.
- `shown` is kept with the row (CR-3, lib/rowmemo.md) and shared: never change what comes back.
- A row passed in must have all three columns (`blankRow()` in tests): a bare `{ files }` throws.
- The exports keep their own Files lines as written (the line, not its parts): only text cleaning and edits moved.
- Small picture copies are not here: they need the folder and are made on demand by `makePreview(thumbKey(…))`
  (lib/thumbs.md), already one helper.

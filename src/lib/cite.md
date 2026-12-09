# `src/lib/cite.ts`

Citations (AP-8, mock-up agreed by the user): the tag `[@key]` in a field (`uncite`, `citedIn`, `citeOrder`,
`rowCites`), the mark drawn for it (`markFor`: `[1]` or `[Lima, 2023]`), one Sources list entry in each style
(`entry`: APA 7, MLA 9, Chicago, Plain, as escaped HTML), a source's file (`readSource`, `writeSource`), a new
source's key (`keyFor`) and the picker's search. Pure; the files are `lib/sources.svelte.ts`. Format: docs/wiki.md.

- **Used by:** `lib/sources.svelte.ts`, `lib/fountain.ts`, `lib/fdx.ts`, `lib/voice.svelte.ts`, `screens/Write.svelte`,
  `Review.svelte`, `Print.svelte`, `ExportPrint.svelte`, `TextField.svelte`, `FilesCell.svelte`, the Cite screens.
  **Tests:** `tests/unit/cite.test.ts`, `tests/unit/untrusted.test.ts`, `tests/e2e/citations.spec.ts`.

## Rules and pitfalls

- `citeOrder` keeps each row's cited keys with the row (CR-3, `rowCited`, `lib/rowmemo.ts`).
- `CITE` takes the space before a tag with it, so a mark sits against its word ("factory.[1]") and taking a tag out
  leaves no double space. The same pattern is in `lib/format.ts` (toHtml, clearMarks) and `lib/script.ts` (a file's
  credit); keep them alike.
- Numbers follow the order of first use through the script (Dialogue, On screen, Files, row by row), so they change
  as rows move: a script stores only keys, never numbers.
- A key the wiki doesn't have (yet: still syncing, or deleted) draws `[?]`, never nothing, so the gap is seen.
- Author and year: people come from `author` ("Ana Lima and Sam Okafor", or "Lima, Ana; Okafor, Sam"); with none,
  the publisher stands in (an organisation as author goes in `publisher`). Titles are kept as typed (APA's sentence
  case isn't forced).
- `entry` escapes every field; only an `http(s)://` link becomes a link (SE-3).

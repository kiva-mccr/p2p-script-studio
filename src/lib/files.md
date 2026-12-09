# `src/lib/files.ts`

Writing and reading in the shared folder so that two computers never clash (FX-2): `writeText` (retried quietly by
`patiently`, aborted on failure), `writeFile` (the same, once, for a file or a Blob; the one place a file is written),
`readJson` (null while a file is half-written; reads through lib/read.ts, as every read does), `jsonNames`, `randomId` (letters and digits for a new name or id), and
`stamp`, a time that sorts as text.

- **Used by:** every file that writes in the shared folder (`lib/folder.ts`, `lib/history.ts`, `lib/comments.ts`,
  `lib/wiki.ts` …), and `randomId` by those that name new files or ids (`lib/script.ts` for row ids).
  **Tests:** through the e2e tests (`tests/e2e/editor.spec.ts` fails writes on purpose).

## Rules and pitfalls

- Only new files, apart from script.md, which only the keeper writes: a Windows network drive refuses to replace a
  file another computer has open, and OneDrive can hold one while it syncs (FX-1).
- `patiently` never retries a lost OK (`NotAllowedError`, `SecurityError`): only a click can bring it back.
- A write that fails is aborted, or Chrome's unfinished `.crswap` file stays behind.
- Write files only through `writeText` or `writeFile` (CU-1 joined 14 copies of the same three lines): an unfinished
  write must be aborted, and `writeText` is the one to use where a busy network drive should be tried again.

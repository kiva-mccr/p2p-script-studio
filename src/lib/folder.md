# `src/lib/folder.ts`

Everything read or written inside the picked folder: the list of scripts, one script's `script.md`, a new script,
and the files in its `assets/`.

- **Used by:** `lib/scriptlist.svelte.ts`, `lib/people.ts`, `lib/shared.ts`, `screens/Editor.svelte`, `screens/FilesCell.svelte`. **Tests:**
  `tests/unit/folder.test.ts`, and the e2e tests through the stand-in folder (`tests/e2e/folder.ts`).

## Rules and pitfalls

- `scriptAt(root, path)` finds a script folder with its script.md as found (TS-3): opening reads the text from that
  file instead of asking the drive for it a second time. `findScript` is the same without the file.

- `listScripts` reads the folders eight at a time (PF-21, `eachAtOnce`); the list is sorted after, so the order is as before.

- `addAsset` writes the file it is given: it also copies files already in the folder (Reuse a file, Use in
  script), which stay as they are. A person's own file is taken through `usable` by its screen first (lib/usable.md).
- `addAsset` copies nothing when assets/ already has the same file (AS-4, `lib/samefile.ts`): it returns that file's
  line, which the row may already have, so callers add it with `withLine` (lib/script.ts), never `[...files, line]`.
- `readScript` and `writeScriptFile` try again quietly for about 5.5 s (`patiently`, `lib/files.ts`) before throwing.
  Only the keeper writes script.md (FX-2, `lib/saving.svelte.ts`).
- Names are checked case-blind (Windows and OneDrive treat `Trailer` and `trailer` as the same folder) and lose
  the characters OneDrive refuses (`safeName`).
- `addAsset` with `onProgress` or `signal` (AP-72) writes in 4 MB pieces, reporting the bytes written; an abort or a
  failure removes the half-written file (its real name is there, empty, from the start).
- `isCopyOf` tells whether a Files line is a copy `addAsset` made of a file of that name (RV-12's "In row").
- A file picked for a row is copied into `assets/`, never moved; a name already there gets " 2", " 3" … (`freeName`,
  also used for the wiki's files and a comment's files, so all three name copies the same way; `isCopyOf` reads them
  back with the same `nameParts`).
- `createScript` with `from` (AP-15) copies the template's intro, sections and rows with new row ids, and the
  `assets/` files its rows use (a missing one is skipped); never History, comments, takes, plan.md or credits. The
  copy is written before script.md, so the list never shows it with missing files. `template` adds `template: true`.
- `scriptHead` is one folder's line in the list (title, status, last edit, editor); `listScripts` is every folder's.
  The script list itself goes through `lib/scriptlist.svelte.ts` (AP-40), which calls `scriptHead` only for scripts
  the browser hasn't seen or whose files changed.
- `scriptFronts` (AR-10g) is every script's title and front matter, for credits: only the start of script.md is read
  (16 KB; a longer front matter reads the whole file), never its rows or History. `frontOf` (lib/script.ts) reads a
  front matter only when its closing line is whole, since a slice can end mid-line.
- `addAsset` with `fresh` (PL-1b, a file a plugin made) skips the same-file check: it is always written as a new file.
- `addAsset` with `name` (AS-18, quick-add) copies under that name (a free one near it) in place of the file's own; a
  same file already there is still used as it is, under its own name.
- `newestCopy` / `newestAsset` (WK-1): what Replace swaps out: the name itself, or the last of its copies in an
  unbroken run from " 2". Not `isCopyOf` (any number): "sales 2024.png" is a file of its own, not a copy of
  "sales.png" (found by the fresh-eyes review). With the name itself gone there is nothing to replace.

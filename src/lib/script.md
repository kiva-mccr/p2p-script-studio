# `src/lib/script.ts`

Reads `script.md` into sections and rows and writes it back (docs/script-format.md), plus the front matter helpers
and how a Files line is read (a path, a link, or plain words). `paragraphs` splits pasted text into lines for
Paste a draft (AP-13). A row's `Timeline:` line is kept as text here and read by `lib/timeline.ts`; a Files line
ending ` (timeline)` is a file only for the timeline (`timelineOnly`), and `readFileRef` reads it without the mark.

- **Used by:** `lib/folder.ts`, `screens/Editor.svelte`, `screens/FilesCell.svelte`. **Tests:**
  `tests/unit/script.test.ts` (including: the example script is written back byte for byte).

## Rules and pitfalls

- The row's fields are not named here: `scriptFormat(fields)` reads and writes whatever `lib/fields.ts` lists (read
  lib/fields.md before adding one). `parseScript` / `writeScript` are that for `ROW_FIELDS`; `rowData` / `rowFrom` turn
  a row into a change file's and back; `blankRow` is a row with nothing in it. Never write a row out as
  `{ type: 'row', dialogue: '', … }`.
- A row's `more` holds the lines after its last field that start with a label this copy doesn't know (a newer copy's
  field): kept as they are, written back after the fields, compared and merged as "Other lines".

- The front matter is found in one place (`frontLines`): `parseScript` and `frontOf` (AR-10g: just the front matter
  from the start of the file, for credits) both use it. `frontOf` drops the last line it is given, which may be cut.
- Never drop text: anything the format does not describe is kept as a note and written back as it was.
- `readFileRef`: only `http(s)://` is a link. A `[x](javascript:…)`, `data:` or `vbscript:` line is words (SE-3); it
  once became a live link in Images & files and Assets.
- Rows are renumbered on every write; ids never change. Give missing ids when a script is loaded (`giveIds`), not
  when it is written, or a row that has not been saved yet gets a new id on each save.
- `giveIds` also gives a new id to a row whose id an earlier row has (KP-22): Write's lists are keyed by row id, and
  a row twice (copied by hand, or the big example's Shorter cut) blanked Write with Svelte's each_key_duplicate.
  That new id comes from the old id and the copy's number, never at random: two computers opening the same file
  must agree on it, or a change file saved on one adds the row again on the other.
- `giveIds(script, true)` mends only repeated ids and leaves a missing one empty (KP-23): History reads versions
  one by one, and a missing id's new one is random, so the same row would get a different id in each version.
- Every reader of a saved version, a change file's sides or text from the folder reads it with `parseVersion` (KP-30),
  never bare `parseScript`: a version holding a row id twice otherwise matches the copy with the first row, so
  History said "Edited rows 1 and 2" when only row 1 changed, and merges and folds paired the wrong rows. Only
  Write's own load (`giveIds` in full, lib/saving) and front-matter-only reads parse bare. History's comments key rows without parsing them: `mendIds`.
- `keepSame(old, fresh)` (KP-24) puts back each block of the old script that reads the same (JSON, the row's id in
  it) in place of its new copy. Write keys rows by the block object itself (sections have no id), so without it every
  fold of someone's change made every row anew, and a box being typed in or clicked lost its cursor.
- A line inside a field that starts with a label or `#` is written with a backslash in front, or it would read
  back as a label or a heading.
- `Timeline:` is a label like the others, so a field line starting with it is escaped. Change files written before
  SB-1 have no `timeline`: `lib/changes.ts` reads it as ''.
- `Speaker:` (#221) is a label too, one line, written before Dialogue and only when set; a row without it is the
  narrator's (`speaker: ''`), so older scripts write back byte for byte. Older apps read the line as the row's note.
- A Files line may end with a citation, a picture's credit (AP-8), before ` (timeline)`: `readFileRef` and
  `timelineOnly` read the line without it.
- A Files line is read and written in `lib/fileline.ts` (CR-1, part 2); this file only passes its readers on.
- `readFileRef` strips a video's edit (AS-5, ` (edit: …)`, lib/clipedit.md) as it does a credit and ` (timeline)`.
- `withAuthor` puts a renamed person's new name in place of the earlier one (ME-1), never both.

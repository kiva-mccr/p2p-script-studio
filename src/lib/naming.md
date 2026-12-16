# `src/lib/naming.ts`

Name the files one by one (AS-10, Kiva 2026-12-10, layout A of https://claude.ai/artifact/UnhKLdNuTyLg9Zdjqw6BMq):
`cameraName` (IMG_, DSC, PXL_, VID_, Screenshot, GOPR, DJI, WhatsApp, or any run of six digits), `toName` (the files
directly in assets/ with such a name, in the order rows first use them, not missing), `newName` (a typed name made
safe, with the file's own extension), `renameInRows` (every Files line and Timeline `without` that names the file; `renameInRow` for one row, Replace's, AS-33) and
`renameAsset` (the file and the rows together, with `back` and `again` for one Undo / Ctrl+Z step).

- **Used by:** `screens/Assets.svelte` (the button's count), `screens/NameFiles.svelte`. **Tests:**
  `tests/unit/naming.test.ts`, `tests/e2e/namefiles.spec.ts`.

## Rules and pitfalls

- The file moves with `move` from lib/prune.ts: the browser's `FileSystemHandle.move` (one rename on the drive), else a
  copy and a delete. A name taken already gets " 2" (`freeName`); Undo does the same if the old name was taken meanwhile.
- A change in letter case only is no rename (`newName` gives null): Windows sees the same file, and the copy fallback
  would write over it and then delete it.
- The rows' change is saved through `apart` (lib/saving.svelte.ts), not as a step of its own: the Undo offer's act is
  the one step, so Ctrl+Z puts back the file and the rows together. Every move calls `announce`.
- Only the file's path changes on a line: its edit, credit and ` (timeline)` stay as they were.
- AS-12: a rename changes every part of the Timeline line that names the file: `without` and `same place`. A new
  part that holds a path goes in `renameInRows` too. AS-30e: `place …` parts hold paths, so a row whose Timeline line
  mentions the old path anywhere is renamed (and its boxes' keys, its clips on top).

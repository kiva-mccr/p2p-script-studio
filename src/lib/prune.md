# `src/lib/prune.ts`

Files no row uses (AS-3, mock-up https://claude.ai/artifact/4oygLFFApoZujmY5vJL5nq, agreed by the user,
2026-12-04): `unusedFiles` (the files directly in a script's assets/ that no row's Files line names), `lastUsed`
(the newest History version naming each), `moveOut` / `moveBack` (to the script's `removed/` folder and back, for
Undo), `bringBack` (a missing file a row names, found in removed/, goes back on its own) (sizes are `sizeText`, lib/time.ts, as everywhere else).

- **Used by:** `screens/Prune.svelte`, `screens/Editor.svelte` (`bringBack` in its missing-files check). **Tests:**
  `tests/unit/prune.test.ts`, `tests/e2e/prune.spec.ts`.

## Rules and pitfalls

- Names are compared in lower case: Windows ignores case, so a row's `assets/Leaf.JPG` uses leaf.jpg.
- The published video's thumbnail (video.md, YT-2) counts as used: an uploaded one is in no row. `unusedFiles` reads
  video.md and throws if it can't, so a busy folder never offers the thumbnail for clearing out (Prune shows nothing). `moveOut` asks video.md again
  and skips the thumbnail: one just chosen may be saved after the list was read (fresh-eyes review). The page saves the
  choice at once rather than after the typing pause.
- Only Files lines count: a Timeline line names only pictures already in its row's Files. Folders inside assets/,
  hidden files and `.crswap` files (being written) are never listed.
- Files are moved, never deleted: the network drive has no Recycle Bin. `removed/` is emptied by hand in Explorer.
- No grace time for new files (the user said no to "a file added in the last hour is left alone"): a teammate's row
  saved after the move is covered by `bringBack` instead.
- `move` uses `FileSystemHandle.move` where the browser has it (one rename, however big the file), else copies and
  deletes (the sealed app's IndexedDB folder has no move).
- Every move calls `announce`, so others' apps look at the script.
- `move` is also the rename of AS-10 (lib/naming.ts), given the free name it is to have.

# `src/lib/replace.svelte.ts`

Replace a picture with a newer version (AS-33, Kiva 2026-12-16, mock-up
https://claude.ai/artifact/GqsXUoungJY57un2EccUxG): the rows Write shares (`shareRows`), the other rows naming a file
(`usedElsewhere`), the swap on chosen rows (`swapInRow`: line i only, its Timeline parts through `renameInRow` in lib/naming.ts when no other line still names the file), the note's words, and `Replacer`: one Files cell's Replace (start, the file chosen or reused, the swap, Undo, "Replace it there too").

- **Used by:** `screens/Write.svelte` (shares), `screens/FilesCell.svelte` (Replace). **Tests:**
  `tests/unit/replace.test.ts`, `tests/e2e/replace.spec.ts`.

## Rules and pitfalls

- Only the path changes on a line (and every Timeline part naming it, as a rename does): the edit, credit and
  ` (timeline)` stay, so the picture keeps its place, timing, turn and crop (Kiva's pick).
- Other rows are never changed by Replace itself: the note offers "Replace it there too" (Kiva: "give me a choice").
- `sharedRows` is null outside Write (no context): Replace then changes only its own row and offers nothing more.
- Row numbers count rows only, from 1, as Write's `numbers` does.
- The Edit window is opened again on the new file (the cell's tiles are keyed by their line), so the cell must have
  the new file's preview first (`shown`), or the window would close while it loads; the edit so far is written on the
  line before the swap, so nothing done in the window is lost, and Undo puts back that line.
- A newer version under the old name is copied in as "name 2.jpg" (`addAsset`'s `freeName`); the old file stays.
- Fresh-eyes review (PR AS-33): a swap lands only if the window is still open on the same line naming the same file
  (a slow copy can finish after Done or a removal); a file the row already has is refused (a rename would merge two
  places into one); only pictures the window can edit are taken; Undo and "Replace it there too" change paths only,
  on rows looked up again by id, so later edits and a teammate's merged change stay.

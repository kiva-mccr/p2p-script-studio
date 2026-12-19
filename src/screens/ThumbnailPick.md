# `src/screens/ThumbnailPick.svelte`

The window that chooses the published video's thumbnail (YT-1): the pictures in the script's Images & files, each a
button, after a first tile "Upload a picture…" (YT-2, Kiva's pick: a picture from this computer, or one dropped on
the window, copied into assets/ and chosen); "No thumbnail" takes the choice away.

- **Used by:** `screens/ExportPublished.svelte`. **Tests:** `tests/e2e/published.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Only files in the script's folder that a browser shows as a picture (`fileKind` 'image', lib/filekinds.ts). An
  upload goes through `usable` (rules/folder.md) and then `addAsset`; whatever still isn't 'image' (a HEIC that
  couldn't be converted, a text file) is refused with a note, never copied in.
- The chosen picture in no row (an upload) heads the grid, or the window wouldn't show what is chosen.
- An uploaded thumbnail is in no row: lib/prune.ts reads video.md so "Not used in any row" never lists it.
- While a picture is copying the window can't close and nothing else can be picked (fresh-eyes review: a slow copy
  finishing after another choice switched the thumbnail back). A HEIC that couldn't be converted is refused in this
  screen's words: `usable`'s note says it was added as it is, which here it isn't.
- A failed copy shows its Notice in the window, which stays open (rules/screens.md: `problem` alone shows nothing).
- A `<Window>` (CR-8); the file names are the person's: `data-hide`.

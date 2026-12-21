# `src/lib/tilepics.svelte.ts`

What the asset browser's tiles show of their files (AS-37, moved out of Reuse a file): `TilePics` keeps each
picture's thumbnail (made the first time its tile comes into view, `seen`), each video's and sound's length, and
the skim under the pointer (`skim`, `leave`). One per screen, closed with it (`close`).

- **Used by:** `screens/SharedFiles.svelte`, `screens/Assets.svelte`, `screens/FileTile.svelte`. **Tests:** `tests/e2e/shared.spec.ts`,
  `tests/e2e/previews.spec.ts` (the Assets tab's TIFF and PDF pictures: `more`).

## Rules and pitfalls

- A `TileFile` is made once per file and kept by the screen (a Map by key): a new object each draw would make the
  tile's `seen` watch its element again.
- Thumbnails (PF-21) are made through `makePreview` with the file's `thumb` key, so they are the small copies kept
  in this browser, never the photo itself drawn small. They are shared with the other views (lib/madepics.md): `close`
  lets them go through `revokePreview`, never `URL.revokeObjectURL` (that would blank them elsewhere).
- The skim is asked of `skimOf` at every move (KP-28): one kept here outlived its stills once 24 newer videos were
  skimmed, and drew nothing. `close` never closes the stills (lib/skims.ts keeps them while the app is open).
- `more` (AS-37b): kinds that get a picture besides photos, videos and Word files. The Assets tab asks for a TIFF and
  a PDF's page 1; Reuse a file doesn't (EX-33 is still open).
- `closed` stays true: a screen that opens again makes a new `TilePics`.
- `skim` reads the picture's box on a pointer move (never while the screen is being made).

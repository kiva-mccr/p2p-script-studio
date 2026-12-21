# `src/lib/tilepics.svelte.ts`

What the asset browser's tiles show of their files (AS-37, moved out of Reuse a file): `TilePics` keeps each
picture's thumbnail (made the first time its tile comes into view, `seen`), each video's and sound's length, and
the skim under the pointer (`skim`, `leave`). One per screen, closed with it (`close`).

- **Used by:** `screens/SharedFiles.svelte`, `screens/Assets.svelte`, `screens/FileTile.svelte`. **Tests:** `tests/e2e/shared.spec.ts`,
  `tests/e2e/previews.spec.ts` (TIFF and PDF pictures in both browsers; a ProRes-like video's icon and length).

## Rules and pitfalls

- A `TileFile` is made once per file and kept by the screen (a Map by key): a new object each draw would make the
  tile's `seen` watch its element again.
- Thumbnails (PF-21) are made through `makePreview` with the file's `thumb` key, so they are the small copies kept
  in this browser, never the photo itself drawn small. They are shared with the other views (lib/madepics.md): `close`
  lets them go through `revokePreview`, never `URL.revokeObjectURL` (that would blank them elsewhere).
- The skim is asked of `skimOf` at every move (KP-28): one kept here outlived its stills once 24 newer videos were
  skimmed, and drew nothing. `close` never closes the stills (lib/skims.ts keeps them while the app is open).
- `PICTURED` (Kiva 2026-12-21, "all assets should have a thumbnail"): the kinds drawn, the same in the Assets tab and
  Reuse a file (the Assets tab alone had TIFF and PDF before, `more`). A kind added to `makePreview` goes here too.
- A video that gives no still (a codec no browser decodes, Apple ProRes) still gets its length, from the file's header
  (`videoLength`, lib/frames.ts): the tile shows its icon and length, and doesn't skim.
- `closed` stays true: a screen that opens again makes a new `TilePics`.
- `skim` reads the picture's box on a pointer move (never while the screen is being made).
- A splat's tile (AS-38b) shows its start view from `splatThumb` (lib/splat.ts, `import()`ed), not its preview: a
  splat's preview is the file itself, drawn live, too heavy for a wall of tiles.
- A text file (AS-38c) has no picture: its first lines go in `lines`, and the tile draws them as a little page.

# `src/lib/madecopy.ts`

Small copies of pictures no browser shows itself, beside a TIFF (AS-38c, Kiva's pick 2026-12-21, mock-up
https://claude.ai/artifact/1LxH1kUyg6FSSYhqAeC5Lp): `madeCopy(file, name)` makes an iPhone's HEIC or HEIF a JPEG
(heic-to, through lib/usable.ts's `shown`) and reads a Photoshop file's flattened picture (ag-psd, MIT).

- **Used by:** `lib/preview.ts` (a `tif` kind that isn't a TIFF). **Tests:** `tests/e2e/thumbnails.spec.ts`.

## Rules and pitfalls

- Only ever `import()`ed: heic-to (with libheif, about 1.5 MB) and ag-psd are fetched when such a file is shown, never
  on start-up.
- These kinds are `tif` in lib/filekinds.ts ("a picture the browser can't show itself"), so every place that shows a
  TIFF's small copy (tiles, rows, print, the storyboard, the kept copies) shows them too.
- A Photoshop file's layers are never read (`skipLayerImageData`): the flattened picture saved with it ("Maximize
  compatibility", on by default), else the small thumbnail kept in the file. One with neither keeps its icon.
- A HEIC added through the app becomes a JPEG on its way in (lib/usable.md); this is for one copied in by hand.

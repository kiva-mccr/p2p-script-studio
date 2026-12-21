# `src/lib/thumbs.ts`

Small copies of pictures, videos' stills with their length (PB-9) and Word files' page 1 with their page count (EX-32, plus a big copy for the big view), kept in this browser (PF-21, Kiva's idea, 2026-12-08): `keptThumb` gives a picture's kept
copy, `keepThumb` keeps one, `thumbKey` names a picture by its script folder and path. In memory for this visit (at
most 1,000) and in IndexedDB (`p2p-script-studio-thumbs`) for the next ones. Nothing is written to the shared folder.

- **Used by:** `lib/preview.ts` (`makePreview` with a key, `warmThumbs`), so `FilesCell`, `Timeline`, `Assets` and
  `SharedFiles` get the copies. **Tests:** `tests/e2e/shared.spec.ts` (kept across a reload, made again when changed).

## Rules and pitfalls

- The copies made on opening a script (`warmThumbs`, lib/preview.ts) each wait for a quiet moment (CR-5,
  lib/quiet.md); a picture on screen is made at once.

- A copy is used only while the file's size and date match (`stamp`): a picture replaced by someone else gets a new
  copy. Finding it costs a `getFile` (no bytes read), never a read of the photo.
- The key is the folder's name, as History's cache (`nameKey`): two scripts with the same folder name (the example and
  a real script) only share a copy when size and date both match too.
- `used` is written at most once a day per copy; one not used for 30 days is dropped by a sweep once per visit.
- Storage refused (a private window): nothing is kept and pictures are read as before.
- A new IndexedDB database goes in For IT (`lib/forit.ts`), as this one does.
- AS-38b: the size of a small copy (`TALL`, `WIDE`, `fits`) and the making of one (`shrink`, `canvasBlob`) live here,
  so lib/boxpicture.ts (fetched only when needed) shares them with lib/preview.ts without an import loop
  (`npm run imports` refuses one).

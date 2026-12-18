# `src/lib/usable.ts`

Files as every browser shows them (FT-2, the user's Go 2026-12-13: "this sort of image conversion should apply to not
just profile pictures but also ones uploaded as script content", "use the original assets when possible, but when
not possible things need to be universal and simple"). `usable(file)` is asked for every file on its way into the
folder: the file itself when the browser shows it, a JPEG of the same name for an iPhone's HEIC or HEIF. `shown(blob)`
is the same for a picture that is only drawn (lib/portrait.ts). `usable` answers `{ file, said }`: `said` are the
words for the page when it converted, or couldn't.

- **Used by:** `screens/FilesCell.svelte` (Images and Files), `screens/TimelinePanel.svelte` (Add pictures),
  `screens/WikiPage.svelte` (a page's files), `lib/comments.ts` (a comment's files, as it is saved),
  `lib/sources.svelte.ts` (a source's picture), `lib/portrait.ts` (your picture). **Tests:**
  `tests/unit/usable.test.ts`, `tests/e2e/usable.spec.ts`, `tests/e2e/you.spec.ts`.

## Rules and pitfalls

- The original is never changed when the browser can show it: no shrinking, no re-saving, no metadata taken out.
  Only HEIC and HEIF are converted, to JPEG at 0.92. Asked twice, a file is converted once (a JPEG is itself).
- What a file is comes from its first bytes (file-type 22, MIT, through `inside` in lib/filekinds.ts), not its name or the type the browser reports: a
  HEIC named `.jpg` is converted, a JPEG named `.heic` is left alone.
- heic-to 1.6 (LGPL-3.0, its `/csp` build, used as published and unchanged; the user: "lgpl is fine but gpl isn't")
  is 3 MB and `import()`ed only when a HEIC arrives; file-type (72 KB) with the first file added. Neither is in the
  site's first file. Keep heic-to a file of its own (LGPL: it must stay replaceable).
- `usable` never throws: a file that can't be read, or a HEIC that can't be converted (offline, a damaged photo),
  goes in as it is, and `said` tells the person. `shown` throws, so a screen that needs the picture can say so.
- One at a time: heic-to decodes a whole photo in memory, so a screen converts in its own line of copies, never
  with `Promise.all` (found in review: twenty phone photos at once is about 2 GB).
- Only where a person's own file enters, never in `addAsset` or `addWikiFile` themselves: those also copy files
  already in the folder (Reuse a file, Use in script), which must stay as they are, and a copy that changed its
  name broke "In row" (found in review).
- A new place where a person's file enters the folder calls `usable` (rules/folder.md; `usable.test.ts` holds the
  list). Files already in the
  folder, and copies between scripts (Reuse a file, a new script from another), are left as they are.
- Not converted: videos, sound, TIFF (drawn by utif, lib/preview.ts), RAW and anything else.

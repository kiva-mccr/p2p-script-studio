# `src/lib/usable.ts`

Files as every browser shows them (FT-1, the user's Go 2026-12-13: "this sort of image conversion should apply to not
just profile pictures but also ones uploaded as script content", "use the original assets when possible, but when
not possible things need to be universal and simple"). `usable(file)` is asked for every file on its way into the
folder: the file itself when the browser shows it, a JPEG of the same name for an iPhone's HEIC or HEIF. `shown(blob)`
is the same for a picture that is only drawn (lib/portrait.ts); `converted(from, to)` are the words for the page.

- **Used by:** `lib/folder.ts` (`addAsset`: Images and Files, the timeline's pictures), `lib/comments.ts`
  (a comment's files), `lib/sources.svelte.ts` (a source's picture), `lib/portrait.ts` (your picture), and up front in
  `screens/FilesCell.svelte` and `screens/AttachBox.svelte` so the tile shows the picture. **Tests:**
  `tests/unit/usable.test.ts`, `tests/e2e/usable.spec.ts`, `tests/e2e/you.spec.ts`.

## Rules and pitfalls

- The original is never changed when the browser can show it: no shrinking, no re-saving, no metadata taken out.
  Only HEIC and HEIF are converted, to JPEG at 0.92. Asked twice, a file is converted once (a JPEG is itself).
- What a file is comes from its first bytes (file-type 22, MIT), not its name or the type the browser reports: a
  HEIC named `.jpg` is converted, a JPEG named `.heic` is left alone.
- heic-to 1.6 (LGPL-3.0, its `/csp` build, used as published and unchanged; the user: "lgpl is fine but gpl isn't")
  is 3 MB and `import()`ed only when a HEIC arrives; file-type (72 KB) with the first file added. Neither is in the
  site's first file. Keep heic-to a file of its own (LGPL: it must stay replaceable).
- `usable` never throws: a file that can't be read, or a HEIC that can't be converted, goes in as it is, as before.
  `shown` throws, so a screen that needs the picture can say so.
- A new place where a person's file enters the folder calls `usable` (rules/folder.md). Files already in the
  folder, and copies between scripts (Reuse a file, a new script from another), are left as they are.
- Not converted: videos, sound, TIFF (drawn by utif, lib/preview.ts), RAW and anything else.

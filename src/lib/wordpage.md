# `src/lib/wordpage.ts`

A Word file's pages as pictures (EX-32, Kiva's Go and picks 2026-12-18, mock-up
https://claude.ai/artifact/QZ3KswQZhj5sxaRXKDnTh6): docx-preview (Apache-2.0) draws the .docx in the locked box
(public/sandbox.html, lib/sandbox.md), and the box takes a picture of one page at a time with WK-1's modern-screenshot.
`openWord(file)` gives the page count and `page(n)`; `close` takes the box away.

- **Used by:** `lib/preview.ts` (`wordFirstPage`), `screens/WordPages.svelte`. **Tests:** `tests/e2e/previews.spec.ts`,
  `print.spec.ts`, `shared.spec.ts` (made-up Word files from `wordFile`, tests/zip.ts, and the example's real one).

## Rules and pitfalls

- Why the box: docx-preview writes `<style>` tags, which the app's policy refuses, and a Word file is someone else's
  file. Nothing about the app's policy or the box's changed.
- The box loads no file (the site's Cross-Origin-Resource-Policy refuses a frame with no origin), so jszip and
  docx-preview are handed over as text inside the page posted to it (`?raw` imports, fetched only when a Word file is
  shown: start-up is unchanged). docx-preview's package `exports` hide its UMD file, hence the `/node_modules/…` path.
- JSZip (which docx-preview needs) is "MIT OR GPL-3.0-or-later": taken as MIT (`CHOSEN` in lib/licences.ts).
- The file goes in as a plugin's does (PL-1b, `give`): into the page's own hidden `input[type=file]`.
- The frame is off the page but laid out (`left: -12000px`): a `display: none` frame draws nothing.
- Before each picture the box shows only that page and sets the page's width on `<html>`: the picture is of the
  whole box page, and was the frame's 1200 px wide with the page in its corner before.
- What the box sends back is only used once `createImageBitmap` decodes it (lib/preview.ts), never shown as sent.
- Each step waits at most 20 s (`WAIT`); a file the library can't read (no `[Content_Types].xml`, an old .doc) gives
  null, and the preview keeps the first lines of its text.
- Fonts: the box can load none (`font-src data:`), so a page uses the fonts on the computer it is drawn on (on a
  Windows PC with Office, the real Calibri and Cambria; elsewhere a stand-in, docs/known-gaps.md).
- The sealed app (file://) has no box: Word files keep their first lines there.

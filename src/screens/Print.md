# `src/screens/Print.svelte`

The print version (EX-1, mock-up 9): title, authors, version and status, then every row in a table (formatting and
equations, files by name with image previews, links, "To find:" notes). Room for notes during production when
asked: a blank Notes column on each row and 2 to 8 Notes lines at the foot of every page (`lines`, EX-15). A text size (`scale`). Columns can be
left out (`hidden`, EX-16); widths come from `lib/printcolumns.ts`. It is seen when
printing (the browser's print window makes the PDF, "Save as PDF"), and with `onScreen` as the export screen's preview (EX-9).

- **Used by:** `screens/Editor.svelte` (to print) and `screens/ExportPrint.svelte` (the preview, and Print's choices). **Tests:** `tests/e2e/print.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- `onScreen` drops the `print-view` class (so it shows on screen and never prints) and the `@page` footer style.
- For printing it is mounted only while printing; when printing, `#app:has(> .print-view) > :not(.print-view)` is hidden
  (the `:has` matters: all screens' styles share one stylesheet, and without it every other page printed blank, #365), so the editor, the
  messages and the GitHub link never print. It must stay a direct child of `#app` (Editor's top level).
- `onReady` waits for the image previews and equations, or the print window shows the page half drawn. A missing
  or broken image is hidden, never waited for.
- `landscape` (EX-18) sets `@page { size }`, which turns the print window's page; Chrome then hides its own Layout
  choice. Paper size stays the browser's.
- The footer (title, version, page N of M) is an `@page` margin box, so the title goes in as an escaped CSS string.
  It is an adopted stylesheet made in code (`lib/pagesheet.ts`, shared with the Storyboard), never a `<style>` tag: the Content Security Policy
  (SE-1) refuses those.
- `<thead>` repeats the headings on every page, and `break-inside: avoid` keeps a row on one page.
- Text sizes are in `em` from the page's font size, so the text size choice scales all of them; images don't.
- `white-space: pre-wrap` sits on an inner `.text` only: on the cell it printed the template's spaces before the text.
- Column widths are set on the `<th>`s (`table-layout: fixed` takes them from the first row); a row's note goes in
  the first column that prints, and a section's `colspan` follows the columns printed.
- The Notes lines (EX-15) are `position: fixed` when printing, which Chrome repeats at the bottom of every page.
  The rows (`.rows`) keep clear of them with a bottom padding just as tall (`.room`, same `--lines` height) and
  `box-decoration-break: clone`, which gives every page that padding. Never a repeated `<tfoot>` (issue #356): Chrome
  stops repeating one taller than a quarter of the page, so 5+ lines in landscape printed over the rows. Neither
  `@page` margin room (a fixed block below the page area moves to the next page) nor a margin-box image or background
  (no full width; backgrounds don't print by default) worked.
- `onScreen` (the export preview) makes the sheet a column that fills its page: the rows scroll, the lines sit under them.
- Tests replace `window.print` and look at the page with `emulateMedia({ media: 'print' })`.
- The credits (AP-31, `credits`) follow the rows, names and blurbs only; the export's Credits switch passes none.
- EX-31 (Kiva 2026-12-17): `names` off at first (ExportPrint's File names tick, `print-names`). Off, a file prints only
  its picture, and a file with none (Word, sound, link) not at all; "To find" notes and citation marks still print.
  Videos, TIFFs and PDFs are drawn by lib/storystills.ts (a video's first frame as it plays, with its edited length
  for the play mark), one after another, keyed by the Files line (two rows can cut one clip differently). Plain
  pictures stay the whole file (sharper in print). A Word file's page as shown is EX-32 (unbuilt).
- A picture linked from another site is never shown (SE-1, the user's pick): only its link. See lib/csp.md.
- Citations (AP-8): marks and a Sources page after the rows, each an option (`citeMarks`, `citeSources`, on by
  default, remembered). Only sources print: a plain wiki page's mark is left out and the rest are numbered without
  it. With author and year the list is alphabetical (by first author's surname, else publisher or title; sorted from the fields, never by stripping tags from the HTML, which CodeQL flags).
- Pictures are made after the screen opens and one at a time (EX-31): a `gone` flag set by the cleanup stops the
  loop and frees any picture made after closing, and onReady isn't called (KP-69; the storyboard's KP-65 is alike).

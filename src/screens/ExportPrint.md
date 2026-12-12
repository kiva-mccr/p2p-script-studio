# `src/screens/ExportPrint.svelte`

Export > Print / PDF (EX-1, EX-9): the page as it will print in the middle, Print's choices on the right. Print… hands
the choices to the Editor (`onPrint`).

- **Used by:** `screens/Export.svelte`. **Tests:** `tests/e2e/print.spec.ts`, `export.spec.ts`, `credits.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Printing still goes through the Editor: it mounts the real `Print.svelte` at the top level, which the print CSS
  needs. The preview's own Print sits inside this screen (`onScreen`), never printed.
- Print keeps its keys from before EX-9: `print-notes`, `print-lines`, `print-line-count` (EX-15, 2 to 8, kept while
  the lines are off), `print-scale`, `print-hide` (EX-16: the hidden columns, in the order they were unticked),
  `print-page` ("landscape" or empty, EX-18), `print-cite-marks`, `print-cite-sources`. The Credits switch is the
  shared one (`creditsSwitch`, `export-credits`), shown only when the script has credits.
- The preview is one Letter page in CSS px (816 × 1056, turned for landscape) with Print's margins as padding (53, 45
  and 60 px: the 725 / 965 px the rows print at), shrunk with `zoom` to fit the box's width and 75% of the window's
  height, never under 60% so the words stay readable. Change both if Print's margins change. The page keeps the
  paper's shape: Notes lines take room at its foot and the rows scroll above them (issue #356).
- Under Print… a help line says to pick "Microsoft Print to PDF" if words can't be selected in the PDF (issue #266:
  Adobe PDF's printer, with some settings, makes a PDF of pictures of text).
- At least one column prints: the last ticked box is disabled.

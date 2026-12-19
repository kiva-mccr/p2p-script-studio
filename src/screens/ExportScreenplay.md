# `src/screens/ExportScreenplay.svelte`

Export > Fountain and Final Draft (EX-3, EX-4, EX-9): `kind` says which. Fountain shows the file as saved beside
roughly how a screenplay app shows it; Final Draft shows only the look (its file is XML). The settings the two share
(who speaks, sections as scene headings, row numbers and files) are remembered apart (`export-fountain`, `export-fdx`).

- **Used by:** `screens/Export.svelte`. **Tests:** `tests/e2e/export.spec.ts`, `credits.spec.ts`;
  `tests/unit/fountain.test.ts`, `fdx.test.ts`, `together.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- The file and the look read the same `screenplay(script, how)` (lib/exported.md), so a change to which rows, numbers
  or speakers show reaches all three at once. Only how each is written differs (`lib/fountain.ts`, `lib/fdx.ts`, the
  `look` snippet here): a new kind of paragraph needs all three.
- The look hides what the apps hide: Fountain's notes and plain sections (`notes` false); Final Draft shows its
  General paragraphs.
- Final Draft's one checkbox, "Row numbers and files", sets both `numbers` and `files` (board 27 drew one).
- With more than one voice (#221), "Speaker name" reads "Narrator's name" (rows with no speaker) and a list gives each
  speaker's rows and read time (`cast`), the narrator first.
- Fountain's two previews scroll together, row by row (EX-34, lib/together.md): the file is drawn from
  `fountainPieces` (a span for the title page, then one per scene) and the look wraps each scene in a `data-at` div;
  both number them the same way. A section heading and the row under it are one place (`joined`): the heading's piece
  alone (".INTRO") is a text node Cover's sweep can't tell is the script's (cover.spec failed on it). A new paragraph
  kind stays inside its scene's piece and div.
- Fountain's two previews (the file and the look) share one height cap, so both are `box-sizing: border-box`; without
  it the file's padding and border made it 34 px taller (issue #236).
- Fountain's last caption has 8 px above it (`.pair + .caption`); Final Draft's sits tight under its page, as it
  always has (found when the screen was split, AR-3: the pictures before and after are compared).
- The Credits switch is the shared one (`creditsSwitch`), shown only when the script has credits.

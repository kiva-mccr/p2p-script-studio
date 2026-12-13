---
paths:
  - "src/**"
  - "tests/fixtures/**"
  - "docs/script-format.md"
---
# The script's format, rows and what is shown

Rules for anything that reads, writes, shows or works something out from a script's rows. Learnt from earlier steps: add a rule here when a step teaches one, and a test for it when a
look at the files can hold it (`tests/unit/rules.test.ts`).

- A row's fields are one list (CR-1, lib/fields.md): a new field is one entry at its end (`tail`, never `base`). Make
  a row with `blankRow()`, a change file's with `rowData`/`rowFrom`; compare with `fieldText`, never field by field.
- A Files line's options are one list too (lib/fileline.md): read with `readFileRef`/`fileOption`, change with
  `setFileOption`; never a regex for a credit, an edit or ` (timeline)` anywhere else.
- A row's results are kept with the row (CR-3, lib/rowmemo.md): something worked out per row on every key goes through
  `perRow`, listing all it reads; `layoutmemo.test.ts` holds kept against fresh. Never `$state.snapshot` the script on a key.
- Sensors (CR-7, lib/sense.md): a new whole-script function or action gets `sensed`/`sense` around it (never inside a
  loop over rows); readings hold names and numbers only. In the console: `sensors.on()`, `sensors.summary()`, `sensors.csv()`.
- `tests/fixtures/every-feature.md` uses every feature of the format; `everyfeature.test.ts` holds today's reading of it
  to the golden .json made before the rebuild, with a message naming what broke. A new format feature goes in it
  (`UPDATE_GOLDEN=1 npx vitest run everyfeature`, then read the .json's diff).
  `variants.test.ts` does the same for 20,000 full scripts made from it (every tenth in `npm test`, all in CI or with
  `VARIANTS=all`, about a minute); a failure writes the script and today's reading to test-results/variant-<n>/.
- Citations (AP-8, lib/cite.md): a tag `[@key]` in a field is left out of anything read aloud, counted, timed or
  exported. A new place that shows, reads aloud, counts, times or exports a row goes through `shown(row)` (CR-2,
  lib/shown.md; `plain`/`marked` for other text, `toHtml` for the page), never the raw field; shown.test.ts holds it.
- Two versions of a script are compared through `rowSpan` first (AR-2, lib/rowspan.md), reading whole only when it
  gives up: a new comparison over a long History that parses both scripts whole makes History slow again.
- A saved version, a change file's sides or any old text is read with `parseVersion` (KP-30, lib/script.md), never
  bare `parseScript`: an old version can hold a row id twice, and only mended ids pair rows the way Write does.
  rules.test.ts lists the few files allowed to parse bare.
- An export never walks the script itself (AR-3, lib/exported.md): which rows, their numbers, the title lines, the
  screenplay's settings and the rows in time come from `lib/exported.ts`; rules.test.ts holds it. A format's settings,
  preview and Save are its own `screens/Export<Name>.svelte` in an `ExportFrame`; what is slow to make again lives in
  the export session (lib/exportsession.svelte.md).

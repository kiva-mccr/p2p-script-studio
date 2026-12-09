# `src/lib/fields.ts`

The one definition of a row's fields (the core rebuild, stage 1; the user: "a fully future proof recursive system,
where if the attribute is missing it just grabs it from data"). `ROW_FIELDS` lists each field once: its key in a
`Row`, its label in script.md, the name people see, and its kind (`text`, `line`, `list`). `Row`'s type is made from
the list. `COMPARED` (what a conflict and History compare) and `ROW_PARTS` (what Ctrl+Z and "the same row" look at)
come from it too, with `more`: the lines of a row this copy of the app doesn't know.

- **Used by:** `lib/script.ts` (reading and writing), `lib/changes.ts`, `lib/merge.ts`, `lib/steps.ts`,
  `lib/history.ts`. **Tests:** `tests/unit/fields.test.ts` (a made-up newer copy with two more fields),
  `tests/unit/script.test.ts`, `tests/unit/everyfeature.test.ts` (one script using every feature of the format, held
  to what the app read before the rebuild; a new feature of the format is added to its script).

## Rules and pitfalls

- **Adding a field is one entry, at the end of the list**, with `tail: true` and without `base`. Never in the middle,
  never with `base`: the five `base` fields are the ones copies of the app from before the list know by key. A later
  field is written after them in script.md and travels inside `more` in change files, so an older copy keeps it as
  lines it doesn't know and a newer one reads it back (`rowData` / `rowFrom` in lib/script.ts).
- Three promises, each tested: a field missing from a file reads as empty and nothing is written for it while it is
  empty (unless `always`: the three columns); a label this copy doesn't know is kept byte for byte (`more`); a new
  field needs no change to reading, writing, comparing or merging.
- A label this copy doesn't know is only looked for after the columns (from a `tail` field on): "Narrator: hello" in
  Dialogue stays dialogue. It is one to three words, the first with a capital, then a colon: a new field's label
  must look like that. A Files line typed by hand without its "- " that looks like one ("Stock shot: a forest") now
  reads as such a label and is kept as typed, out of the Files column; the app has always written the "- ".
- Screens still name the fields they show (Write's three columns): the list covers the file and what is compared,
  not the page. A field's `comment` is the name comments know its column by (`on_screen`, not `onScreen`).
- `fieldText` / `setFieldText` turn any field into one text and back (a list's items one a line): compare and
  combine through them, never with `row.files.join` and a special case.

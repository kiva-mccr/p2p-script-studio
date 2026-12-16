# `src/lib/addas.ts`

Several files added to a row at once (Kiva 2026-12-16: "if there is a sequence it goes in the sequence, if only a
collage it adds to the collage", then swap with Use as; mock-up https://claude.ai/artifact/7fr3czfj1L9c9G4Aqg4ZRL).
`addAsFor`: what the row already is, for so many files (`sequence`, `collage`, `top`); `addedAs`: the row's Files and
Timeline line with the files added that way. `ADD_AS`: the three names for "Add as" in Reuse a file.

- **Used by:** `screens/FilesCell.svelte` (Choose a file…, a drop, Reuse a file), `screens/SharedFiles.svelte` (Add as),
  `screens/TimelineTracks.svelte` (`spotOnTop`: several clips on top at once, each in the first free small corner).
  **Tests:** `tests/unit/addas.test.ts`, `tests/e2e/addas.spec.ts`.

## Rules and pitfalls

- What the row is: a collage adds a place for each file, unless one of its places plays in turn (they join it); a
  sequence of two or more takes them in turn; an empty row or a row of one picture gets a collage when two or more
  come at once, and a single file joins in turn, as before.
- Collage on a sequence keeps the sequence as place 1. Sequence on a collage joins the place that plays in turn, else
  the last place. On top: each a clip on top from the row's start, in the first free small corner (`freeSpot`,
  lib/swap.ts), its Files line marked ` (timeline)`.
- Files copied one at a time (FilesCell) decide once for the batch, then each joins as it lands: collage and sequence
  both give the same result one by one as all at once.
- A file the row has already, or one that isn't a picture (a PDF, a link), adds no place: only its Files line.
- Fresh-eyes review (PR 824): only new pictures count for what the row becomes (`addAsForLines`; a chosen file is
  taken as `assets/<its name>` before it is copied); On top marks only the pictures, a PDF stays a plain line; with
  every corner taken, `said` says the new clips share one; a ready-made layout is dropped when the count of places
  changes; `clip runs`/`waits` goes back to `stops` when a new picture becomes last, and says so (as lib/swap.ts).

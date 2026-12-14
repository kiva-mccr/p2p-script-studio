# `src/lib/fill.ts`

Quick-add (AS-18, Kiva's picks 2026-12-14): what filling a note still to find, or finding a missing file, does to
the script's rows. `noteName` names a file after the note it fills, `fillNote` puts lines in place of a note in every
row that has it (and says what it changed), `unfill` takes that back, `foundName` is the name a missing file's copy
gets, and `pathOf` the file a reused line names.

- **Used by:** `screens/QuickAdd.svelte`. **Tests:** `tests/unit/fill.test.ts`, `tests/e2e/quickadd.spec.ts`.

## Rules and pitfalls

- A note is matched by `assetKey` (its words, ignoring case and its people), as Assets lists it once: a note given to
  Ana in one row and Sam in another is filled in both.
- A note marked " (timeline)" passes the mark on to what fills it (`markTimelineOnly`); a line the row already has is
  not added twice, nor one given twice (AS-4 hands back the same file for a duplicate); a second copy of the note in one row goes.
- `unfill` swaps by the row's id and the exact lines put in, against the rows as they are now (others' saves stay); a
  row deleted since is left, and one that already has its note back is left.
- `noteName` takes the note's words through `noteWords` (lib/finders.ts) and `safeName`, at most 80 characters, with
  the chosen file's extension in lower case: "Drone shot of a river (to find: Ana)" + DJI_0042.MP4 is
  "Drone shot of a river.mp4" (spaces kept, as Name files one by one does).
- `foundName` keeps the missing name when the extension matches (ignoring case), else its stem with the chosen
  file's extension: a file is never stored under another kind's extension.

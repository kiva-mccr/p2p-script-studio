# `src/screens/QuickAdd.svelte`

Quick-add on one item of the Assets tab (AS-18, Kiva's pick A, 2026-12-14, mock-up
https://claude.ai/artifact/6y7zEg1CAirZTadsYYsNfK): a note still to find gets **Add** (Choose a file…, Reuse a file…,
Paste a link), a missing file of this script's own assets/ gets **Find it…** (Choose a file…, Reuse a file…), both
drawn by `AddMenu`. Files dropped on the item come through `add`.

- **Used by:** `screens/Assets.svelte`. **Tests:** `tests/e2e/quickadd.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A note: the files are copied in one after another (`usable` first, then `addAsset` named by `noteName`, Kiva's pick
  "after the note"), then `fillNote` puts them in every row that has the note, saved with `onApart` and offered as one
  Undo with `again`, so it is one Ctrl+Z step (as AS-10's rename). Undo puts the note back; the copied files stay in
  assets/ (Files no row uses lists them). A reused file keeps its own name.
- A missing file (Kiva's pick: missing files too): one file, copied in under `foundName`. Under the missing name no
  row changes and a notice says it is in the folder and `onFiles` has the Editor look for missing files
  again (the 5 s check is woken only by others' news, so the item stayed under Missing); under another name
  (another kind, or the same file already there by another name: AS-4) `renameInRows` points the rows at it, with
  Undo. Reuse a file does the same with the reused file.
- The item leaves the list once filled, and this part with it: everything it offers (`fill`, `found`) runs before
  that, and Undo's closures read the script through `script()`, never the item.
- Reuse a file opens inside the item: if only some of the ticked files copy, the note is filled with those and the
  window goes with the item (its "couldn't be copied" message too). A drop on that window is not the item's
  (Assets' `inWindow`). For a missing file it takes one file and no link (`one`).
- Choose or drop several and one fails: the ones copied before it still fill the note, and the notice names it. A
  choose or drop while a copy runs says so and adds nothing. A note gone meanwhile (a teammate filled it) offers no
  Undo: the notice says the file is in assets/, in no row.
- Paste a link's box runs `linked` on Enter and on blur; Enter and Esc take the box away first, and the blur that
  follows does nothing (`if (!linking)`): it filled the note a second time, or filled it on Esc (fresh-eyes review).
- Locked (a published script, `lock.on`): Assets draws no QuickAdd and takes no drop.

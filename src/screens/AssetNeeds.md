# `src/screens/AssetNeeds.svelte`

"Needs doing", the band at the top of the Assets tab (AS-37b, Kiva's pick 2026-12-19: a band on top, not mixed in):
the files a row names that aren't in the folder ("Missing"), then the notes for shots still to find or film, each a
dashed tile with its row numbers. A note can be given to people (`Finders.svelte`, AS-2, #211); a note gets Add and a
missing file Find it… (`QuickAdd.svelte`, AS-18), and a file dropped on either fills it.

- **Used by:** `screens/Assets.svelte`. **Tests:** `tests/e2e/assets.spec.ts`, `tests/e2e/quickadd.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Quick-add (AS-18, screens/QuickAdd.md) is on notes and on missing files directly in this script's assets/, never
  while locked (`canFill`). A drop on the tile goes to its `QuickAdd` (`fillers`, by `assetKey`, read when the drop
  lands: not reactive), which stays drawn under the "Drop to fill" sign so it can take it. The fill ways are also at
  the top of the tile's right-click list.
- Giving a shot to someone changes the Files line in every row that has it and calls `onChange`, so it saves, merges
  and gets History and Ctrl+Z like any edit. `script` is bound for that, as in Credits.
- A note's words and a file's name are the script's: `data-hide`.
- Not `FileTile`: nothing here has a picture, a skim or a big view.

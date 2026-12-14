# `src/screens/Assets.svelte`

The Assets tab (EX-6, board 12): every file, link and "still to find" note in the script, grouped by what needs
doing (missing, still to find, in the folder or linked) or by row under the section names. A row number goes to
that row in Write; a file's name or picture shows it big (AS-17), a link's name opens the link. Each item still to find or film can be given to people
(`Finders.svelte`, AS-2, #211). Below the list, files no row uses (`Prune.svelte`, AS-3). Files with a camera's name are named one by one from
the "Name files one by one" button (`NameFiles.svelte`, AS-10), shown only when there are some.

Quick-add (AS-18): a note still to find gets Add and a missing file Find it… (`QuickAdd.svelte`), and a file
dropped on either fills it.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/assets.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- Quick-add (AS-18, screens/QuickAdd.md) is only in the by-need list, on notes and on missing files directly in this
  script's assets/, never while locked (`canFill`). A drop on the item goes to its `QuickAdd` (`fillers`, by
  `assetKey`, read when the drop lands: not reactive), which stays drawn under the "Drop to fill" sign so it can take
  it. The fill ways are also at the top of the item's right-click list.

- Find and the kind chips (AS-16a, screens/KindChips.md, lib/browse.md) narrow every list (by need and by row, where a
  row or section with nothing kept is left out); the counts at the top stay whole. Matched by `assetKey`, since
  `assetRows` and `assetList` are separate calls with objects of their own.

- See it big (AS-17, Kiva's pick 2026-12-13, screens/LookBig.md): a click on the name or the picture of a file that
  is in the folder; ← → go through the files as listed (`lookable`: by need or by row, each file once, links and
  missing files left out). A link still opens the link and a missing file still says it isn't there (`open`). The
  picture is a button only for the pointer (`aria-hidden`, not in the Tab order): the name does the same. The
  right-click menu has both See it big and Open in a new tab.

- Rename (AS-16c): F2 on a file's name or its right-click menu (`fileActs`, which also shows it big, opens it and goes to its rows)
  turns the name into a box, its stem chosen; Enter or leaving the box renames through AS-10's `renameAsset`, one
  Undo step; Esc leaves it (and is stopped there, so nothing else takes it). The box belongs to a place (`placeId`: the row, by
  row), not the file: a file in two rows showed two boxes that took the keyboard from each other and closed both.
  Locked while the box was open: nothing is renamed. Only a file there in this script's own
  `assets/`, never while locked; a name that only changes case or is empty does nothing (`newName`).

- Giving a shot to someone changes the Files line in every row that has it and calls `onChange`, so it saves, merges
  and gets History and Ctrl+Z like any edit. `script` is bound for that, as in Credits.

- It is given `missing` by the Editor, which keeps it up to date, so the list and the tab's count always agree.
- "Order" is remembered in this browser (`assets-order`).
- Thumbnails (AP-19) are pictures, TIFFs, a PDF's page 1 or a video's still (AP-39), never a player, from the folder, as blob URLs;
  one that won't draw or play is hidden. Sound and text get none here. Each shows as soon as it's made, pictures from
  their kept copy (PF-21); an edit makes only new ones, and one is revoked only when its file leaves the list (all
  of them were made again after every edit before).
- Text after an `{#if}` loses its leading space in Svelte: the " · " separators are written as strings.
- Under "In the folder or linked" each file shows its first row's words (#212, `excerpt`), between its name and its
  row numbers; the name is capped at 40% so the words get room. They aren't in a control, so feedback mode covers them.
- A picture linked from another site is never shown (SE-1, the user's pick): only its link. See lib/csp.md.
- A file opens through `openFile` (lib/openfile.md, SE-3), never its own blob: tab: an `.html` or `.svg` from the
  folder would run as a page of the app. Links are only http(s) (`readFileRef`).
- A published script (YT-1c, `lock.on`): "Name files one by one" is not drawn, as renaming rewrites the rows.

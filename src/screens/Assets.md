# `src/screens/Assets.svelte`

The Assets tab (EX-6, board 12; an asset browser since AS-37b, Kiva's picks 2026-12-19, mock-up
https://claude.ai/artifact/5xcYFcs9XK9MWVszpzke9f): every file and link in the script as a tile (`FileTile.svelte`,
the same as Reuse a file's: picture, video skim, sound waveform) or, with the List icon, a line with its facts
(`FileList.svelte`). What needs doing (missing files, notes still to find) is a band above them
(`AssetNeeds.svelte`). Order puts the tiles in one grid or row by row under the section names. A row number goes to
that row in Write; a click on a file shows it big (AS-17), a link opens the link. Below, files no row uses
(`Prune.svelte`, AS-3). Files with a camera's name are named one by one from the "Name files one by one" button
(`NameFiles.svelte`, AS-10), shown only when there are some.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/assets.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- This script / Every script (AS-37c, Kiva's pick 2026-12-19: a switch in the tab): Every script draws
  `SharedFiles` `inline` in place of the tab's own browser, band, hint and unused files, with its own Find, chips and
  Tiles / List. Not remembered: the tab opens on This script, where its to-do is.

- The tiles are `here` (in the folder or linked); what `needs` doing is only in the band, in both orders and both
  views. The chips and Find (AS-16a, screens/KindChips.md, lib/browse.md) narrow both, matched by `assetKey`; the
  "Needs doing" chip leaves only the band. The counts at the top stay whole.

- Tiles or List is remembered (`assets-view`, '' is tiles: Kiva's pick "Tiles first"), like the order
  (`assets-order`); both are listed in Settings (screens/ScreenChoices.md).

- A tile's row numbers and its rename box are drawn through FileTile's `children`, placed over the tile's last
  lines (`.rows`, `.rename`): a button can't hold another button or a box. The tile's own last line is a blank
  (`uses` is a no-break space) so the row numbers have their room.

- The arrows move across the tiles and their row numbers (lib/tabgrid.md); Space shows a file big, Enter is the
  tile's click (the same), F2 renames. The rename box stops its keys from reaching the grid.

- The List's facts (lib/fileinfo.md) are read only while it is shown, four files at a time, each once. Under a name
  are the words of its first row (#212, `from` in the line), the script's words: covered in Feedback.

- Its tiles draw the same kinds as Reuse a file's (lib/tilepics.svelte.ts `PICTURED`; a TIFF and a PDF's page 1 since
  AP-19, in Reuse a file too since EX-33).

- See it big (AS-17, screens/LookBig.md): ← → go through the files as shown (`lookable`: each file once, links left
  out). The right-click menu has See it big, Open in a new tab, Rename and Go to row.

- Rename (AS-16c): F2 on a tile or a line, or the right-click menu, puts a box over the name, its stem chosen; Enter
  or leaving the box renames through AS-10's `renameAsset`, one Undo step; Esc leaves it. The box belongs to a place
  (`placeId`: the row, by row; 0 otherwise), not the file: a file in two rows showed two boxes that took the keyboard
  from each other and closed both. Locked while the box was open: nothing is renamed. Only a file there in this
  script's own `assets/`, never while locked; a name that only changes case or is empty does nothing (`newName`).

- It is given `missing` by the Editor, which keeps it up to date, so the band and the tab's count always agree.
- A picture linked from another site is never shown (SE-1, the user's pick): only "Link ↗". See lib/csp.md.
- A file opens through `openFile` (lib/openfile.md, SE-3), never its own blob: tab: an `.html` or `.svg` from the
  folder would run as a page of the app. Links are only http(s) (`readFileRef`).
- The published video's thumbnail in no row (YT-2b, Kiva's yes 2026-12-19; uploaded on Export › Published video)
  gets its own tile under "Published video", its last line "Thumbnail" (`readVideo`, read once as the tab opens).
  Not renamed (a rename rewrites rows, not video.md); shown with All or Pictures and no Find; a row's picture chosen
  as the thumbnail has no second tile.
- A published script (YT-1c, `lock.on`): "Name files one by one" is not drawn, as renaming rewrites the rows.

# `src/screens/SharedFiles.svelte`

Reuse a file (AS-1, board 29; #262, board 81): a window in the page, opened from "Reuse a file…" in a row's + Add.
This script's own files and links first ("In this script", each with the rows using it), then every other script's
files and links as tiles, grouped by script, newest edited first; Find narrows by name; a click ticks a file (numbered
in the order picked) and a second click unticks it, Ctrl+click does the same and Shift+click ticks every file shown from
the last one clicked (Kiva, 2026-12-11); "Add 3 to row N" adds them in that order. A double-click shows the file big
(AS-17, Kiva's pick B, 2026-12-13: it added just that one before) and leaves the ticks as they were.
Without `onAdd` it only browses ("Files in every script", from the script list's Files, AS-1b): every script is
listed, a click on a file shows it big (it opened a new tab before AS-17), and a script's name opens that script.

The tiles themselves are `screens/FileTile.svelte`, and their pictures, lengths and skims `lib/tilepics.svelte.ts`
(AS-37: shared with the Assets tab); the pitfalls below about thumbnails and skims are kept there too.

Drawn `inline` (AS-37c, Kiva's pick 2026-12-19) it is part of the Assets tab under "Every script", not a window: it
only browses, this script's own files first ("In this script", no link on that heading), its top line without a
title, and Find doesn't take the cursor. `onClose` there goes back to This script.

- **Used by:** `screens/Assets.svelte` (inline), `screens/FilesCell.svelte`, `screens/List.svelte`, `screens/QuickAdd.svelte`, `screens/TimelineTracks.svelte` (the inset track's Add, `one`). **Tests:** `tests/e2e/shared.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- `addAs` (Kiva 2026-12-16, lib/addas.md): given by a row's Files, the footer has "Add as: …" (AddMenu, the add
  dropdown's style): it starts on what the row is for the files ticked, and once picked keeps that pick; onAdd gets it.
  The clips on top take several too now (no `one`); only a missing file found again (QuickAdd) keeps `one`.

- `where` (AS-18): what the Add button says the files go to, in place of "row N" (Assets: "rows 3, 7"). `one`
  (AS-18, a missing file found again): one file at most, never a link; a tick takes the place of the last, and only the
  first file of a Shift+click run or Ctrl+A is added.
- `onAdd` gets every file added, in the order picked, each with the script it was copied from ('' when used as it
  is). They are copied one after another; if one fails, the ones before it are already added and the rest stay ticked.
- `onAdd` only adds: the window closes itself (`onClose`) once every file is in. A caller that closed it in `onAdd`
  hid the "couldn't be copied" message and the still-ticked files after a partial add (KP-13).
- The kind chips and Find (AS-16a, screens/KindChips.md, lib/browse.md) narrow what is shown but keep what is ticked;
  Find reads a file's name and its rows' words (`words`, lib/shared.ts). A wiki file is in no chip's "Not in any row".
  The chips' row is `.kinds`: `.bar` is the skim's bar (absolute), and a row named so was drawn under the window.
- "Shift+click ticks a run" in the footer is the `pick-keys`
  helper (Settings › Help and helpers), shown only when adding (browsing, a click opens).

- Keys (AS-16b): the arrows move across the tiles (lib/tabgrid.md, Tabster), Space, a double-click or a tile's See it big icon (AS-17: Lucide's, with a tooltip, screens/IconButton.md; the word
  "Look" before) opens it big
  (screens/LookBig.md), Enter is the tile's own click (a tick, or the big view when browsing), Ctrl+A ticks every file shown
  after those already ticked. Space's keydown is stopped on the tile, else the button's click would tick it too.

- List (AS-16c, screens/FileList.md): Grid / List beside the chips, two icons with tooltips since AS-17 (their names are still Grid and List); the list's facts (lib/fileinfo.md) are read only
  while it is shown, four files at a time, each once per opening. A file's right-click menu (`fileActs`: See it big, Tick,
  Open) is on the grid's `.cell` and the list's line. No ⋯ helper here (`data-dots="off"`): it sat on the tick's ring, and on
  a line's file size; a tile's See it big icon and the right-click do its job. In the list, Shift+click's run, Ctrl+A's numbering and ← → in the look follow the lines as sorted (`inOrder`).

- A double-click is two clicks first: the tile is ticked and unticked again before the big view opens, so the ticks
  end as they were. Never tick on a timer to tell the two apart: a single click would feel slow.
- A `Window` (screens/Window.md): Esc or × closes it, no browser dialogs.
- Thumbnails (PF-21) are made only when a tile comes into view, through `makePreview` with the picture's `thumbKey`, so
  they are small copies kept in this browser, never the photo itself drawn small (that read every photo in full on
  every opening, and looked harsh). Blob URLs, revoked when the window closes. One that won't draw is hidden.
- This script's files show at once; the other scripts fill in as they're read, with "Looking through the other
  scripts…" below them, and the count at the top waits until all are in.
- The key of this script's pictures is `dir.name`, as in Write, so the copies Write made are the ones shown here.
- Videos (AS-13, Kiva's pick B, 2026-12-11): the tile shows the still `makePreview` keeps (PB-9) and the length;
  the video's own blob URL is revoked at once. The pointer across the picture skims: ten stills, made once
  by `stillsAt` (lib/frames.md, in a worker) the first time it moves there, drawn on a canvas over the still,
  cropped to fill, with a bar for where it is. Without WebCodecs `stillsAt` gives null and only the still shows.
  AS-14b: the stills are lib/skims.ts's, kept while the app is open (the moment under the pointer asked first, the
  nearest come shown meanwhile); the window never closes them, it only stops drawing them.
  It asks `skimOf` at every move and keeps only the file look-up (KP-28): a skim of its own outlived its stills once
  24 newer videos were skimmed (they're closed when dropped), and drew nothing over the plain still. A skim that
  `failed` (no worker) isn't asked for again until the window opens again.
- A file that can't be copied (still syncing, removed) says so in the footer; the window stays open.
- A file or link of this script itself is added as the same line, never copied (no "Copied from"). Its list is read
  from script.md as saved, so a link added in the last few seconds may not be in it yet; its assets/ files always are.
- A picture linked from another site is never shown (SE-1, the user's pick): only its link. See lib/csp.md.
- A file opens through `openFile` (lib/openfile.md, SE-3), never its own blob: tab: an `.html` or `.svg` from the
  folder would run as a page of the app. Links are only http(s) (`readFileRef`).
- The Wiki group comes first (AP-69). With `wiki` it adds to a wiki page: a picked file is copied into wiki/assets
  (`addWikiFile`; the wiki's own file is used as it is), onAdd gets its name, and links are left out.

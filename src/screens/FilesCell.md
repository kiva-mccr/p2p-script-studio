# `src/screens/FilesCell.svelte`

A row's "Images & files" column: a chip for each line (a file in the script's folder opens in a new tab, a link
opens its page, plain words are shown in italics), × to remove, and Add (choose a file, paste a link, or
describe something still to find, or reuse a file from this or another script: `SharedFiles.svelte`, AS-1, #262),
files dropped from Explorer onto the cell (#262), or a picture pasted with Ctrl+V (#304). Files in the folder show a preview above their chip (`Preview.svelte`, AP-19:
picture, PDF page 1, video, sound, first lines of text or Word); linked images show a thumbnail. Files with no
preview get their kind and size on the chip. A file with a preview has no chip: its name and × fade in over the
preview's bottom on hover or focus (#209, AP-58).

- **Used by:** `screens/WriteRow.svelte`. **Tests:** `tests/e2e/editor.spec.ts`, `shared.spec.ts`, `previews.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- Files added join what the row is (`whole`, the row; lib/addas.md): decided once for a batch (Choose a file…, a
  drop, Reuse a file with its Add as), and onChange gets the row's new Timeline line with the Files. Without `whole`
  they are only added to Files. A notice from the add (the run-on no longer running on) goes after the HEIC one in
  one line (`told`): one replaced the other before (usable.spec).

- `fitTo` (AS-20, from WriteRow): a clip's turn in the row and what decides it. The tile plays a fitted clip in it,
  and the Edit window shows it (lib/voice.svelte.ts `fitTurns`; Review's FilePreviews takes the same).

- Added files (chosen, dropped, pasted) pass `usable` in `copyIn` (lib/usable.md): one at a time in the copy line,
  with the tile and its × already showing (a batch of phone photos converted at once would take all the memory;
  found in review). A HEIC's tile gets its picture once converted, and a note says it was saved as a JPEG.
- With the `row-add` helper off (Kiva 2026-12-17, "Maybe as a helper??") Add is the plain grey "+ Add" of before
  AS-19, unfolding Choose a file…, Reuse a file… and one box for a link or words (`adding` 'all').
- Add is the Add dropdown (AS-19, the user's pick A, `AddMenu`): Choose a file…, Reuse a file…, Paste a link,
  Describe what to find. It is faint until the row is hovered or focused, as + Add was, so a script isn't a column
  of buttons, and as tall as + Add was (24 px), so no row grows: the tour's drag card needs the next row's cell in
  view at 800 px (tour.spec failed at 32 px). Paste a link and Describe what to find open one small box (`adding` 'link' or 'words'; only the
  placeholder differs: the box knows a link from words, as before). The box closes on Escape (its own keydown,
  stopped there so it doesn't also stop playback) and on a pointerdown outside it (#263), but not while "Reuse a
  file…" is open. Escape puts focus back on Add. Clicks in Feedback's panel
  (`[data-feedback-ui]`) leave it open; opening the ? menu closes it, so feedback on it opens it with Shift (AP-49).
- × calls `onChange` with the shorter list, then `onRemoved(label, before)` so the row can offer Undo (UX-10).
- Previews (`lib/preview.ts`) are made from the folder's files, their blob URLs revoked when the row's files change
  or it closes. A file that is missing shows only its chip; one not really its kind (no preview made, or a video or
  sound that won't play) shows its chip with kind and size.
- AP-39: previews are made once the cell is within two screens (`use:near`). Until a file has been tried, a grey
  `.stand-in` of about its preview's size holds the place (120 px tall for a picture), so rows don't jump.
- Files only for the storyboard timeline (a line ending ` (timeline)`, SB-1) are 30 × 22 thumbnails in one line
  under the row's own files ("Timeline", TL-4, Kiva's pick B 2026-12-21; it replaced the "+2 for the timeline" chip):
  as many as the cell's width holds (`room`, measured; 0 until then), then "+3". A click opens the timeline in Full on
  it (`onTimelineFile` → Write → Timeline's `showFile`: the row picked, or its clip on top when it is one, never both:
  TimelineTracks lets a clip go when a row is picked). × (hover or focus) removes one; each still carries to another
  row and has its right-click menu, but no ⋯ (`data-dots="off"`: it would cover the next thumbnail). The line is
  always 22 px tall, so the row never grows. No picture yet: a grey stand-in; none at all (a splat, a missing file):
  its kind's icon (`iconOf`, FileTile.svelte's module script).
- A file that is not there (still syncing, or renamed) gives a plain message, not an error.
- "From Sam's comment" (`came`, RV-12) works like "Copied from …".
- "Copied from …" under a chip is only kept while the cell is shown; the script does not record where a file came from.
- Drops (#262, `lib/filedrag.svelte.ts`): while files are over the page every cell has a dashed outline and says "Drop here" (HP-3, the `drop-cells` helper, `invites`; switched off, no cell is outlined until the pointer is on it, and a drop works the same; a locked script never says "Drop here"); the one under
  the pointer turns solid (class `drop-over`, never `over`, which is the preview name strip's hidden, absolute class) with "Drop to add to row N" (the user's note: solid says the drop will work). Dropped files
  go through `addFiles`, like Choose a file…. A file of the row carried to another row is never copied: see the AR-7c line below. Solid means the cell contains `fileDrag.at`; the outline never changes the cell's size (that made the page blink, 2026-12-04).
- Paste (#304): the cell has `tabindex="0"`, so a click on it (not on + Add) gives it the focus and Ctrl+V lands
  there; a paste anywhere inside (the link box too) bubbles to the cell. Only `image/` files are taken, renamed by
  `lib/pasted.ts` (a grab is always image.png); with none, the paste is left alone, so text still fills the link box.
- #209: the name over a preview (`.shot .over`) lets clicks through to the preview (which opens the file); only ×
  takes them. A sound keeps its chip (a name over the slim player would hide it); a video being played has its
  controls at the bottom, so the name goes to the top. `.shot` is at least 120 × 48 so a tiny picture's name fits.
  While a previewable file is still untried only its stand-in shows (no chip), so the row doesn't shrink when the
  preview comes. Tests find a previewed file by its preview ("Open name"), not `.chip`.
- AP-23: a link shows its name and site ("Name · vimeo.com", `linkSite`), or with no name its address without
  https:// or www. (`shortLink`); the whole address is its hover title. Typing or pasting a link in the add box opens
  a name box under it (a paste moves the focus there); the pencil (a helper, lib/helpers.svelte.md) or a double-click on the link (AR-7) opens the same two boxes in place
  of the chip (a plain click opens the link after the wait for a second click, lib/clicks.md), and
  Enter writes the line with `namedLink` (options kept; an empty name goes back to the bare link). In a narrow column
  the site gives way before the name (its shrink is huge; the name's stays 1, since a shrink under 1 left the chip's
  buttons spilling out of a narrow column, past the page's edge at 1024 px wide: site crawl, 2026-12-18).
  Cover's `data-hide` wraps the site alone, never the "· " in front (the app's own word: the cover test fails on it).
- AS-13: a placeholder (plain words) is edited like a link's name: the pencil (`Edit <words>`), a double-click or F2
  on the words (they have `tabindex` for F2), or Edit on the right-click menu open one box ("Placeholder") in place of
  the chip; Enter writes it with `namedWords`. The double-click calls `rename` itself, not `double()` from
  lib/clicks.ts: the words have no click job, and `double()` does nothing when the last click's job already ran.
- A picture linked from another site is never shown (SE-1, the user's pick): only its link. See lib/csp.md.
- A file opens through `openFile` (lib/openfile.md, SE-3), never its own blob: tab: an `.html` or `.svg` from the
  folder would run as a page of the app. Links are only http(s) (`readFileRef`).
- A picture's credit (AP-8, with `cite`): solid quotes beside × cite where the file came from: a red X while
  uncredited, a blue check once credited (the user's pick over ©, which read as copyright). Always shown on a chip;
  in the strip over a preview at its left, taking clicks only while the strip shows, so a small preview's middle
  still opens it; the line
  gains ` [@key]` before ` (timeline)`. A credited file shows "Credit [1]"; it and the checked quotes open its card.
- Adding a file (AP-72): `addFiles` closes the menu and shows a `.copying` tile at once, with the still or picture
  made from the picked file (never the copy on the network drive) and a bar fed by `addAsset`'s `onProgress`. Copies
  run one at a time; × aborts (the half file is removed); a failure stays on the tile with Try again. The line joins
  the row only when the copy is whole, and the preview made from the picked file is handed over (`keep`), so it isn't
  made again. Leaving the script mid-copy stops the copy.
- Previews are kept by path in `made` while their line is in the row: a new line makes only its own (the row used to
  remake all of them, and revoked the shown ones' blob URLs first, so pictures blinked). A file that wasn't there is
  looked for again when the row's files change.
- A video with a preview gets ✎ Edit in its strip (AS-5): it opens `EditClip`, and the edit it hands back is written
  on the file's line with `withEdit` (nothing changed: no write). The tile then plays through `MediaPlayer`.
- `locked` (YT-1c): no ×, Edit, + Add or new credit, and a drop or a pasted picture is left alone (nothing is
  copied into the folder). Files still open, and a credit's card shows without Change or Remove.
- A file's right-click menu is `fileActs` (AR-7b, lib/acts.md), on the preview and on the chip: Open, Edit clip, Rename, the
  credit, Remove, each the same call as its button, and none that `locked` hides. A new button goes in both.
- AR-7c (screens/Lift.md): each file (`.shot` or `.chip`) is a thing that can be carried (`carry`, the library's own
  `Draggable`, made in an attachment because there is one per line). Write does the rest: on another row the same line
  is added there (`withLine`, ` (timeline)` dropped, never a copy); outside the rows it comes off this row, with Undo;
  on its own row nothing. The browser's own drag of the picture or the link is refused (Chrome would hand the preview
  over as a .webp file, 2026-12-07). The `grip` helper adds the ⠿ on hover and, while a file is carried, the dashed
  outline on every other row and "Drop to use it here too" on the one under it; off, the carry works with no sign.
  Outside Write there is no manager and nothing is carried. `id` is the row's id (`row` is only its number).
- A file carried over its own row changes the order (Kiva, 2026-12-11): while it is there the cell follows the pointer
  (capture phase) and sets `lift.slot`, the gap above the first file whose middle is below the pointer (the carried
  file and its stand-in, both `data-file-i` of the carried one, are skipped); a blue `.slot` line shows it, unless the
  gap is either side of the file itself. Write moves the line there. The line takes no room (negative margins).
- ✎ Edit is on pictures too (AS-6, `editable`): not a GIF (it moves), a TIFF or a PDF. A picture's window gets
  `picture`, which reads the whole file (`assetFile`); its right-click menu says "Edit picture". A picture shown
  under 110 px wide (`SMALL`, its width from Preview's `onWidth`) has no ✎ Edit over it: on a tiny icon the bar's
  button covered the picture's middle, where a carry starts, and a carry can't start on a button (lift.spec caught it).
- A file's menu lists "Open in <plugin>" for each plugin agreed to (PL-1b, `plugging.at`): `handTo` reads the file and
  hands it over. Offered on a published script too: it changes nothing; saving what comes back is refused there.
- Replace on a picture's Edit window (AS-33): `Replacer` (lib/replace.svelte.ts) does the swap; the cell gives it the
  new file's preview first (`shown`), since the tile, and the window in it, is keyed by its line. Its own hidden picker
  (`data-replace-picker`, pictures only) and its own Reuse a file (`one`). Only with `whole` (in Write).
- A splat (GS-1) gets ✎ Edit (whatever its width), a click on its tile opens the same window (`EditSplat`; a
  download of a 300 MB file was no use), and its menu says Edit view. `locked`: the click does nothing.

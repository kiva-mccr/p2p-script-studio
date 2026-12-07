# `src/screens/EditClip.svelte`

The Edit window of a video (AS-5, mock-up agreed by the user): opened by ✎ Edit on its tile. The whole file paused in
a stage, a filmstrip with yellow ends for the cut (dragged, arrow keys, or times typed), Crop (None / Rectangle /
Flatten, with handles over the picture), Speed (the timeline's slider), Sound (On / Muted), Direction (Forward /
Reverse), the edited length, ▶ to play it as edited, Reset and Done.

- **Used by:** `screens/FilesCell.svelte`. **Tests:** `tests/e2e/clipedit.spec.ts`.

## Rules and pitfalls

- Done, ×, Esc or a click outside all hand the edit back (no Cancel, as in the mock-up); the row writes it on the
  file's line once, so one Ctrl+Z takes it back. Esc in the speed box only leaves the box.
- Sound and Direction are the app's segmented switches (the user, 2026-12-07: the mock-up's toggle "doesn't look right").
- A recorded webm says its length is Infinity until asked for a time past its end: `loaded` seeks far ahead first.
- The filmstrip's stills come from a second, hidden copy of the file, drawn on canvases (no image URLs).
- The file's name is in `data-hide` (Feedback's Cover); cover.spec can't reach this window (the example's .mp4 has no
  preview in test Chromium), so clipedit.spec checks it.
- Playing as edited, a red bar on the filmstrip follows the file's moment shown (backwards too); stopped, it goes and
  the blue mark is where it was left (the user, 2026-12-07). The lengths always show one decimal in even-width digits,
  and the whole video's length sits on its own line, so nothing rewraps while the cut is dragged (Kiva's report).
- Zoom (the user, 2026-12-07): − / + under the stage, or Ctrl + the wheel, draw the picture 1× to 4× in a scrolled
  sheet; the handles and crop are placed on the sheet. The control sits under the stage, not over it, so it never covers
  a corner's handle.
- The magnifier (the user, 2026-12-07): while a corner is dragged or moved with the keys, a round close-up (4× its
  size on screen) drawn from the paused stage video on a canvas, with the crop's edges and a red cross on the corner;
  above the corner, or below it when there's no room.
- Each crop shape is kept while the window is open (`kept`): Rectangle ↔ Flatten brings back where each was left.
- A rectangle snaps to halves, thirds and quarters (`snapRect` in lib/clipedit.ts: edges to those lines, a dragged
  corner's width and height to those sizes); the stage's label says which ("½ width · ½ height"). Alt drags freely;
  the arrow keys never snap.

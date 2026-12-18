# `src/screens/EditClip.svelte`

The Edit window of a video (AS-5, mock-up agreed by the user): opened by ✎ Edit on its tile. The whole file paused in
a stage, a filmstrip with yellow ends for the cut (dragged, arrow keys, or times typed), Crop (None / Rectangle /
Flatten, with handles over the picture), Speed (Speed / Length / Fit the row, AS-20: the timeline's slider, a length typed once, or the row's own length), Sound (On / Muted), Direction (Forward /
Reverse), the edited length, ▶ to play it in place, Whole frame / Result, Reset and Done.

A picture's Edit window (AS-6, `picture`, Kiva's picks 2026-12-11, mock-up
https://claude.ai/artifact/DPtnG32s5Ky499JzRNbMmL): the same window with only Turn (↺ Left, ↻ Right) and Crop, Whole
picture / Result, zoom and the magnifier; the size used in the file's pixels where the timeline's length was.
Replace (AS-33, lib/replace.svelte.md): an Add-style menu in the title bar (From this computer…, Reuse a file…) hands
the edit so far to the row (`onReplace`), which swaps the file and opens the window again; `replaced` is its note.

- **Used by:** `screens/FilesCell.svelte`. **Tests:** `tests/e2e/clipedit.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Speed by (AS-20, Kiva's pick B, mock-up https://claude.ai/artifact/MtjGmuR7Cf2UpNauZnebYQ): Length works out a plain
  speed from the cut and the seconds typed, kept to the guards (`SPEEDS`, 0.05×–1000×) with a notice when it can't; Fit the row sets `edit.fit`
  and plays at `speedOf(inSlot(edit, fit.seconds), raw)`, everywhere in the window (Play, the length). Past the guards a
  note says what covers the rest (the row's clip choice, or its last frame). Disabled with no `fit`.

- Uncapped (Kiva, 2026-12-14): past what an element plays (lib/media.ts `playable`, 1/16× to 16×), Play pauses the
  stage and seeks it to where the clock is, one seek at a time, round the cut, a seek only once the frame moves on; `playbackRate` would throw or clamp. Its own pause comes as
  an event after `back` is reset, so `paused` ignores it while stepped (it stopped Play, fresh-eyes review).

- Find a loop (AS-21, Kiva's picks 2026-12-18, mock-up https://claude.ai/artifact/P8vgf3eKoiop4ciR5rKFrz): the
  button beside the cut's times loads lib/findloop.ts and reads the file small; its best three loops are green marks
  under the strip (best on top, the one in use ringed), and a click on one sets the cut. It never changes the cut by
  itself, nor turns Repeat on: "When the row is longer" (Hold the last frame / Repeat, `repeats`) is its own switch,
  hidden under Fit the row (which clears it). A new file in the window (Replace) drops the marks.
- Drawn by `Window` (CR-8, screens/Window.md): the backdrop, title bar, × and closing are there.
- Done, ×, Esc or a click outside all hand the edit back (no Cancel, as in the mock-up); the row writes it on the
  file's line once, so one Ctrl+Z takes it back. Esc in the speed box only leaves the box.
- Sound and Direction are the app's segmented switches (the user, 2026-12-07: the mock-up's toggle "doesn't look right").
- A recorded webm says its length is Infinity until asked for a time past its end: `loaded` seeks far ahead first (`mediaLength`, lib/media.ts).
- The filmstrip's stills come from a second, hidden copy of the file, drawn on canvases (no image URLs; `drawStills`, lib/clipmedia.ts).
- The file's name is in `data-hide` (Feedback's Cover); cover.spec can't reach this window (the example's .mp4 has no
  preview in test Chromium), so clipedit.spec checks it.
- Playing (round 2, Kiva, 2026-12-08, playable mock-up agreed): the stage's own video plays in place from the playhead,
  round and round the cut; `tick` reads the edit afresh every frame (speed, sound, direction, the cut's ends, the crop),
  so every control works while it plays and nothing is greyed. Backwards it is paused and stepped, muted. The playhead
  turns red and moves, a dotted line where Play was pressed; Pause brings it back there. A click on the strip while
  playing plays on from there. Another player starting pauses it (`paused`, one sound at a time); our own pauses set
  `back` so they aren't taken for that.
- Whole frame / Result: one video element; Result sizes it to the file and moves it with `cropTransform` inside a box
  of the cropped size (as MediaPlayer does). Result is never zoomed and shows no handles.
- Sliding the cut (AS-8, Kiva, 2026-12-08, pick A): the yellow box (a `slider`) is grabbed anywhere but its ends and
  moves the whole cut, its length kept. Only a move of 4 px starts a slide, so a plain click still reaches `look` (the
  playhead); the click that ends a slide is skipped (`slid`). ← → on the focused box slide it (Shift: 1 s), so the
  window's frame-step keys leave `.kept` alone, as they do the ends.
- Keys are caught on the window's capture phase and kept from the page (the script's player also plays on Space):
  Space, ← → a frame (1/30 s; the arrows stay a focused handle's or cut end's), I and O. Not in a text box.
- The lengths always show one decimal in even-width digits, and the whole video's length sits on its own line, so
  nothing rewraps while the cut is dragged (Kiva's report).
- The picture sits in a 20 px gutter (`PAD`) holding the ruler; `.view` scrolls only when zoomed, so a handle at the
  picture's edge makes no scroll bars at 100% (Kiva's report).
- Zoom (the user, 2026-12-07): − / + above the stage, or Ctrl + the wheel, draw the picture 1× to 4× in a scrolled
  sheet; the handles and crop are placed on the sheet. The control sits under the stage, not over it, so it never covers
  a corner's handle.
- The magnifier (the user, 2026-12-07): while a corner is dragged or moved with the keys, a round close-up (4× its
  size on screen) drawn from the paused stage video on a canvas, with the crop's edges and a red cross on the corner;
  above the corner, or below it when there's no room. Drawn by `drawLoupe` (lib/clipmedia.ts).
- Each crop shape is kept while the window is open (`kept`): Rectangle ↔ Flatten brings back where each was left.
- A rectangle snaps to halves, thirds and quarters (`snapRect` in lib/clipedit.ts: edges to those lines, a dragged
  corner's width and height to those sizes); the stage's label says which ("½ width · ½ height"). Alt drags freely;
  the arrow keys never snap. While dragged, guides show every place it can snap to: the ¼ … ¾ lines (named on the
  ruler) and, for a corner, the sizes from the fixed corner (blue); the one it's on is yellow. Shift keeps the video's
  own shape (as wide a part as it is tall) and doesn't snap.
- Copy from another video (AS-7, lib/copyedit.md): the list comes from Write through a Svelte context
  (`sharedEdited`), leaving out this file on this row. A picture's window lists only pictures and a video's only
  videos (`kindOf`, AS-7b); the Copied note sits outside the video-only parts so a picture shows it too. Esc or a click elsewhere in the window closes the panel first.
  The values beside the tick boxes are `.val`, not `.help`, so Hide help text keeps them.
- Played in place backwards, the stage's frames come decoded ahead from lib/backwards.ts and are drawn on a canvas
  over the paused `<video>` (hidden while paused, when the element is sought to the playhead); the cut's end is kept
  warm so going round doesn't wait. Before that the element was sought a frame at a time: chunky sped up (Kiva,
  2026-12-10).
- A picture is read whole from its file (`picture()`; the tile's preview is a small copy), decoded by an `<img>` so a
  phone photo comes upright as its file says, and drawn as turned on the `still` canvas, at most 2400 px a side. The
  crop's handles, Result's transform and the magnifier work on that canvas as on the video (its size is the turned
  picture's). A turn turns the crop and the kept shapes with it (`turnCrop`). No keys but Esc: `raw` stays 0.

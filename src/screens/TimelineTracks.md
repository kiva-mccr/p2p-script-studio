# `src/screens/TimelineTracks.svelte`

The open drawer's tracks (RL-3, out of `Timeline.svelte`): the ruler, the sections, the blocks with their pictures,
the playhead's line and dot with the Now badge beside it (NowBadge.svelte), the voice-over, the strip under them with ◀ ▶ (`TimelineStrip.svelte`), the docked
preview beside them (the Timeline's `docked` snippet) and the picked block's panel (`TimelinePanel.svelte`).

- **Used by:** `screens/Timeline.svelte`, only while the drawer is open. **Tests:** `tests/e2e/timeline.spec.ts`,
  `hold.spec.ts`, `clipedit.spec.ts`, `rowlength.spec.ts`; `screens.spec.ts` (`write-timeline`).
- **Tour:** none.

## Rules and pitfalls

- SW-1b: stitches are written here (`stitchInset`, lib/stitchspots.ts `stitchLine`, a loop refused with a notice);
  `stitchPick` is the end being picked, shared by the stack and the panel.
- Several files for the clips on top at once (AS-32, Choose a file… or Reuse a file…): all at the playhead, each in
  the first small corner no clip on top of the row plays in then (`spotOf`, lib/addas.ts `spotOnTop`), a notice when
  none is; one file keeps the bottom right, medium. Reuse a file's links are left out (it lists them; a link can't be on top).

- The panel is in Full only, its preview small or grown (TL-2c, Kiva's pick 2026-12-21 "In Full only"). In the drawer (`layout`
  `drawer`, Write) one line (`DrawerLine.svelte`) stands in its place: what is picked ("Row 4 · 5.3 s · 2 clips on top"), Play
  from here, and "Change it in Full" (`onFull`; the pick carries over); nothing picked, a hint. In Review, nothing.
- Where the panel is, with nothing picked a hint ("Click a row or a clip on top to change it here.") holds its place,
  and that place (`.panelroom`) keeps the tallest any panel has been (`tallest`; `.panelbox` is its own block so a
  panel's margins count): a panel going or a shorter one coming never shrinks what the body scrolls over, so a body
  scrolled down to a panel doesn't spring back (Kiva's pick "Steady drawer", 2026-12-16).

- It is made again on every unfold: anything that must outlast folding (zoom, the view box, the follow, the
  pictures, the waveforms, the playhead) is the Timeline's and comes in as props. Keep it that way.
- A plain wheel over the tracks zooms, braked (AR-7d, lib/wheelzoom.md), through the Timeline's `zoomBy`, the same
  step as − and +.
- The playhead's dot and the ruler call the Timeline's `Playhead` (`grab`, `move`, `drop`, `nudge`); the box is
  `scroll.tracksBox` and `scroll.inView` (lib/timelinescroll.svelte.md).
- Feedback's Cover (lib/feedback.md): the section titles, a block's On screen words, a placeholder's label and the hover
  text, the cut words and the picked pictures' names are the script's, so they sit in `data-hide`; the ruler's times
  are the app's and show (issue #334).
- A row with no picture and no On screen words shows a small icon (a picture with a line through it), centred in its
  block (#264); its words "No picture" are in the block's hover text and name instead. The icon is drawn in `currentColor`.
- The hover text (UX-8) lines up with the block's right edge (`.tip.end`) when it would run past the timeline's box or
  the window on the right (`showTip` measures; `TIP` is its width with padding).
- Blocks are placed with `left`/`width` in % of the whole length, inside a box zoomed by its width; the box scrolls
  sideways, the page doesn't.
- AR-10l: `bars` ("timeline: bars") is worked out once per change of the blocks, 0.2-1.3 ms in the speed run, not per
  frame; while recording the blocks move every frame, and the bars with them.
- A section's name and length (`.name`) are `position: sticky` inside its button (#332, board 92): they stay at the
  view's left while the section is in it and leave with its end. That needs the button to be `overflow: clip`; with
  `hidden` the button becomes the sticky's scroll box and the name never moves. The ellipsis is on `.name`.
- One cursor (SB-25): `pick` also calls `player.pick(b.id)` (in Review too): the playhead goes to the block's start,
  paused, or plays on from there if playing. So after any click the player is "started" (paused): use `player.on`, not
  `player.started`, for anything that should only happen while sound is playing.
- Playing (`player.on`), the picked block and its row (Write's `lit`) don't light up (#335): only the playing row
  and block move. Paused, they light up again; the panel stays all along.
- `readOnly` (Review): no panel and no choices; a click on a block comments on its row (`onComment`; a hold or
  placeholder on the row before), saved with `on: 'timeline'`.
- A click on a block always brings its row into view (`onShow`), since the drawer never leaves the screen; SB-2's
  "↑ Go to the row" went with it.
- A row's clip longer than the row (SB-20) is drawn by `ClipBar.svelte` on the video's own tile (SB-21): never a band
  on the next row (it read as that row's clip). The row waiting for it is the hold block with `clip`, drawn as the
  video's still, faded and hatched; a click on it picks the row.
- The panel's small pictures are this file's `picture` snippet, passed to `TimelinePanel.svelte`, so they keep this
  file's styles (stills, the ▶ chip, the grey stand-in); the panel only sizes them, with `:global` under `.mini`.
- A video that ends before its turn (Kiva, 2026-12-10) is marked by `ClipEnd.svelte`, one per `clipEnds` entry, beside
  the ClipBars; both read the clip's edited length through `clipOf`.
- A block's right-click menu is `blockActs` (AR-7b, lib/acts.md): Play from here, Show its row, in Review Comment on this row,
  and Remove for a hold or a placeholder. A click on a block is unchanged (the user's pick 7A).
- A row an earlier row's clip runs on over (`covered`) shows its number where its own picture starts (SB-29), not at
  its left edge under the tail, which reads as part of the clip. Covered wholly, the number stays under the tail.
- SB-30: each row's box in the voice lane is a button (not in Review, nor while recording) that opens
  `RowLength.svelte` over it; a click on the pictures only picks the row, and closes it. A take keeps its waveform at
  its own length: a row set longer shows a dotted amber line for the silence after it, shorter cuts it at the row's
  end, both with a small warning; a take cut short draws its waveform at its full length,
  clipped by the box, so the cut part is out of sight rather than squeezed. A box with no take reads "no words · 3 s" or "no take · read time 4 s", or only
  the length where the words don't all fit (`fits`, measured from a ResizeObserver; never a cut-off "no word…").
  The `row-length` helper (`penned`) puts a pencil in the length's place under the pointer.
- KP-36: a take's waveform is drawn from its width on screen (`voWidth`, `bind:clientWidth` on `.vo`) through
  `evenBars`, so every take's bars are spaced alike at any zoom; `waves` holds peaks, not paths.
- AS-22, AS-26: the inset clips lie on the Pictures track: `InsetStack.svelte` wraps the blocks lane and opens upward into a line per place (`stackOpen` hides a tile's hover text meanwhile); the slim Inset line under the voice lane that held only Add is gone (#845, Kiva 2026-12-17: "Just remove it"): clips on top are added from the row's picture line or the open stack's Add (`StackHead`). A picked inset (`insetPicked`) and a picked block (`selected`) clear each other; the inset's panel (`InsetPanel.svelte`) shows in the block panel's place. Every inset change goes through `onFiles(id, files, line)`, one call per row it touches. Reuse a file from the stack's Add (Kiva, 2026-12-14) opens `SharedFiles` with `one`, only where Write passes `root`: the file's line goes through the same `putInset` as a chosen file.
- Step 7 (AS-30d): `insetPicked`, and the collage place picked and lit (`place`, `lit`, TimelinePanel's), are bound up to Timeline.svelte, where a click on the big preview's boxes picks them (lib/grabs.ts).
- TL-1: `layout` (screens/TimelineLayout.md) places the docked preview: `full` makes it wider beside the tracks, `big`
  puts it above them (`.beside` column-reverse), sized from the window's height so the tracks keep their room. The
  styles reach into TimelinePreview with `:global(.preview.docked)`; its own `.docked` widths are the drawer's.

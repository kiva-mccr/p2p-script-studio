# `src/screens/Timeline.svelte`

The storyboard timeline (SB-1, board 63), in a drawer at the bottom of the screen (SB-4, board 76) in Write and Review: a ruler, the sections, the rows with their
pictures (sequence or collage, or the On screen words on a grey card), holds and placeholders, and the voice-over as
a waveform (a dashed "no take" bar for read time). A click picks a block: its row lights up and the panel below
(`TimelinePanel.svelte`) offers its pictures, Sequence or Collage, + Add a picture (only for the timeline), + Hold or + Placeholder, and
▶ Play from here; a hold or placeholder gets its seconds and words, and ✕ Remove.

- **Used by:** `screens/Write.svelte`, `screens/Review.svelte` (read only). The playing preview is
  `TimelinePreview.svelte`, the picked block's panel `TimelinePanel.svelte`, and the push past the bottom that opens
  the drawer `lib/drawerpush.ts` (SB-5); its View button `TimelineView.svelte` (SB-24: Speed, Text, Wide / Upright). **Tests:** `tests/e2e/timeline.spec.ts`.

## Rules and pitfalls

- `byId` and `numbers` are made again only when rows are added, deleted or moved (`order`, CR-4): new maps on every
  key made all 300 blocks work out their text again. Still open (for stage 7's player): each key tears down and
  remakes the blocks' picture parts, about 13 ms on 300 rows with the drawer open.
- Feedback's Cover (lib/feedback.md): the section titles, a block's On screen words, a placeholder's label and the hover
  text, the cut words and the picked pictures' names are the script's, so they sit in `data-hide`; the ruler's times
  are the app's and show (issue #334).
- A row with no picture and no On screen words shows a small icon (a picture with a line through it), centred in its
  block (#264); its words "No picture" are in the block's hover text and name instead. The icon is drawn in `currentColor`.
- The hover text (UX-8) lines up with the block's right edge (`.tip.end`) when it would run past the timeline's box or
  the window on the right (`showTip` measures; `TIP` is its width with padding).
- Mostly a view: every choice goes into the row's `Timeline:` line through `onTimeline` (or its Files through
  `onFiles`), so it saves, merges and shows in History like any edit. Never keep timeline state anywhere else.
- Lengths come from `layout` (`lib/timeline.ts`) with `rowLength` (`lib/voice.svelte.ts`), as Play the script and
  the Resolve / Premiere export: the take's length, else the read time at the speaking speed. A row with neither is left off.
- Blocks are placed with `left`/`width` in % of the whole length, inside a box zoomed by its width; the box scrolls
  sideways, the page doesn't.
- It opens at `fitZoom` (issue #243: a long timeline opened whole was unreadable), measured by `use:fit` the first
  time the tracks show; once set (or zoomed by hand) it isn't refitted, so editing or folding never jumps the zoom.
- Pictures and waveforms are only made once the timeline comes near the screen (`use:near`, as AP-39): made at
  once, they slowed opening a script enough to fail tests under load.
- PB-11: the preview's pictures are drawn by `lib/shotstage.ts` (Pixi.js); Timeline only fetches that file ahead, in
  a quiet moment once the script has pictures, and starts its renderer there too (`warm`, AR-10l), so the first Play
  or unfold doesn't wait on it; the effect's clean-up gives an untaken one back (`cool`), or the left script stayed in memory.
- AR-10l: `bars` ("timeline: bars") is worked out once per change of the blocks, 0.2-1.3 ms in the speed run, not per
  frame; while recording the blocks move every frame, and the bars with them.
- Pictures (`lib/timelinepics.ts`, CU-2) are blob URLs from the script's folder, made once the timeline is first open (or a preview on show) and kept while the script is open, folded too (PB-9:
  folding and opening again read every file and remade every still), revoked when its files change or it is left; a missing
  file, or one whose small copy isn't made yet, is a grey stand-in. Blocks never show the file itself: a photo shows
  its small copy (`small`, made by `makePreview` as Assets' thumbnails, two at a time, at most 240 px tall). Camera
  photos shown as themselves were decoded again each time they scrolled back into view: 60 of them spent about 21 s
  decoding and dropped about 1,800 frames on one pass back and forth. A video's block shows a still from its start
  (never a `<video>` per block, AP-39); while it's being made, or if the browser can't play it, the dark "▶ name" chip.
  That chip alone looked unloaded (issue #205). The playing preview uses the files themselves (`urls`): a photo, or
  the video playing. Waveforms come from `lib/waveform.ts`, made once per take.
- The drawer (SB-4): the section is always `position: sticky; bottom: 0`, so it stays at the bottom of the screen and,
  scrolled to the end, rests under the last row (the last row is never behind it). A script shorter than the window
  gets room above the drawer (`use:pinDown`, lib/pindown.md), or it sat right under its last row (2026-12-08). Its bar (`.foldbar`, not `.bar`:
  that is TimelineBar's class, which tests look for) folds and unfolds it, playing or not; folded, a thin `.strip` of
  the blocks and the playhead. Fold / Unfold is its own button (`.fold`), the last in `.top`, so it sits at the far
  right after zoom and View (SB-10, #238, SB-24); never put it back inside `.foldbar`. Remembered in this browser for every script (`timeline-open`, '1' open); it starts
  folded. It replaced SB-2's Unpin / Pin and the old Hide (`timeline-hidden`, `timeline-unpinned` are no longer read).
- A section's name and length (`.name`) are `position: sticky` inside its button (#332, board 92): they stay at the
  view's left while the section is in it and leave with its end. That needs the button to be `overflow: clip`; with
  `hidden` the button becomes the sticky's scroll box and the name never moves. The ellipsis is on `.name`.
- Open, the strip (the `strip` snippet, `.strip.open`, `role="scrollbar"`) is the tracks' scroll bar, under them in
  `.slider` with ◀ ▶ (`.step`) at its ends (SB-18, #336, board 92); `.scroll` hides the browser's own bar
  (`scrollbar-width: none`), so Shift + wheel and trackpads still scroll it. Sections (`.mark-s`) sit above the blocks
  (`.mark-b`); `.view` boxes the part in view (SB-9, #245): `use:inView` measures `.scroll` on scroll and on resize of
  it and of `.tracks` (zoom changes the tracks' width, not the box's). Picked blocks are `.on` there; the playhead only
  while playing. A press inside the box drags it from where it was held, elsewhere centres it there; letting go, ◀ ▶,
  ← → and Home / End call `showMiddle`, which brings the row in the middle of the view into the script's view
  (`onShow`), never while playing (Play moves the page itself). Its marks are `pointer-events: none`, so the press
  measures against the strip.
- SB-28 (Kiva, 2026-12-10, option A of https://claude.ai/artifact/4dcAq2Wvm61Prt5NWViCYT): folded, the strip sits in
  `.reach` (the bar's whole height) and a drag along it moves the playhead, the script with it (`onShow` as the
  playhead enters a block); a plain click is still the bar's and opens the drawer. The press only becomes a drag
  after `SLOP` px: only then is the pointer captured and playing paused, so a click never moves anything. The click
  the browser sends after the let-go is swallowed (`swallow`, cleared by a timer so a keyboard click is never lost).
  `scrub` keeps the preview above the bar (and its pictures) from the drag's start until the player is there, or it
  would come and go in between. It reuses the playhead's `drag`, `wasOn` and `heldStarted` (playing, it plays on from
  where it's dropped). `.at` is the label over the strip (time and row, the app's words: not in `data-hide`). ← → on
  the bar step a block (`barKey`), folded only. No library: the four looked at (@use-gesture/vanilla, interactjs,
  @neodrag/svelte, svelte-gestures) were stale, heavy or for moving boxes, and the open strip already drags this way.
- The tour (SB-7) opens the drawer for its timeline step through the window's `tour-drawer` event and folds it again
  after, only if it opened it (`byTour`); not remembered. Folding or opening by hand clears `byTour`.
- Open, the tracks and panel scroll inside `.body` (at most about half the screen), never the section: overflow on
  the section would clip the preview above it.
- `use:room` keeps the drawer's height as the page's `scroll-padding-bottom` (so `scrollIntoView` lands rows above
  it) and as `--drawer`, which lifts Undo (App) and the messages (Editor) above it; code that scrolls only "when not in view" compares with `floor()` (`lib/floor.ts`), not `innerHeight`.
  It takes the height from the observer's entry and sets the page's styles only when it changed (AR-10d): reading
  `offsetHeight` there forced a layout of the whole script while it opened, and a style on `<html>` restyles it all.
- Recording (SB-14, #251, board 84): the row being recorded lasts as long as it has been recording (`lengths`, a
  200 ms clock from `voice.started`), so its take shows red (`.vo.rec`) and grows, and the rows after it move right.
  Its old waveform isn't shown meanwhile.
  FX-3: the clock is a requestAnimationFrame loop (a 200 ms one made it grow in steps), counted from the cue (■), and
  until the take is saved (`voice.saving`) the row keeps its recorded length. The scale stays (`span`, `widen`):
  `pct` divides by the length before recording, and the tracks widen once the recording outgrows it. Anything that
  maps a position to seconds uses `span`, not `total`.
- Folded, pictures are not made, except while playing (for the preview); waveforms only open.
- SB-25 (the user, 2026-12-08): playing or not, the drawer looks the same. The playhead (and its dot), the docked
  preview and the picked block's panel are always there; only the playhead moves. Stopped (`!player.started`), the
  playhead is at 0:00 and `now` is the first block. Never hide something because it isn't playing: that is what the
  user found annoying (things appearing and disappearing, the tracks narrowing when the preview came in).
- One cursor (SB-25): `pick` also calls `player.pick(b.id)` (in Review too): the playhead goes to the block's start,
  paused, or plays on from there if playing. So after any click the player is "started" (paused): use `player.on`, not
  `player.started`, for anything that should only happen while sound is playing.
- Playing (`player.on`), the picked block and its row (Write's `lit`) don't light up (#335): only the playing row
  and block move. Paused, they light up again; the panel stays all along.
- The bar's help line ("from the takes, read time where there is none", Review's "click a block…") is the total's
  `title` (SB-25), not grey text in the bar.
- Space (SB-25, `space`): on the timeline's own buttons (blocks, playhead, strip, ◀ ▶, sections, Fold, zoom) it plays
  and pauses (`preventDefault`, so the block isn't clicked again); the Editor's Space leaves buttons alone. Not on the
  panel's or View's controls. Home and End on the playhead go to the start and the end (`player.cue`).
- The drawer spans the whole width (SB-25, `use:fullWidth`, lib/fullwidth.md): to the side tabs in Write, to the
  comments column in Review (over it, the comments were squeezed above the drawer).
- A playhead runs at `player.time`, and the preview (`TimelinePreview.svelte`, #226,
  board 85) shows the picture of the moment: the sequence's shot at `player.elapsed`, a collage's all, a hold the
  last picture before it, a placeholder its words. Open, it is docked in `.body`, right of the tracks (`.beside`:
  `.lanes` holds the strip and `.scroll`, so the strip's box matches the tracks), always; folded, above the drawer's
  right end only while started (playing or paused), so it never covers the timeline (the user's condition from SB-2);
  big (⤢), floating, wherever it was left, always (remembered, `timeline-preview-big`).
  It is rendered in one place or the other (the `preview` snippet), so moving between them remounts it; `big` stays
  here so it survives that. Step ids are block ids (`plan` is made from `layout`). The picture itself is
  `PreviewShot.svelte`, which keeps the old shot until the next is decoded (issue #260).
- The playhead drags (SB-12, #207, board 80), playing or paused (`player.started`): its dot (`.grip`, a 32 × 26 button
  round a 14 px dot) sits in the ruler's top band, above its times (the user: never on them); the ruler is 32 px for it.
  A press on the dot or the ruler grabs it (pointer capture), pausing while held; it works stopped too (AU-13, the
  player then waits there, paused, `player.cue`); `drag` holds the time meanwhile, and `now`,
  `into` and `headTime` follow it, so the preview shows what's under it. Near the box's sides (`EDGE`) a rAF loop
  scrolls the tracks; the time is taken from the pointer clamped to the box, so the head stays at the edge. Let go:
  `player.cue` moves there, and it plays on only if it was playing when grabbed (AU-13; it used to always play).
  Stopping while held (`heldStarted`) drops the drag.
- Playing, the tracks follow the playhead a page at a time, unless scrolled by hand in the last `OWN` ms: only a
  wheel or touch on the box, or the strip and ◀ ▶ under it (#336), count, never a scroll event (focusing the dot
  scrolls too). `ownAt` starts at -Infinity: `performance.now()` counts from the page's load, so 0 blocked following for the
  first 5 s. The browser scrolls for a wheel before the page hears it, so the follow could pull the tracks back first
  and the wheel then held them there (timeline.spec failed in CI, 899 for 0): a scroll the follow didn't make waits
  `SETTLE` ms (300) before it follows again.
- ✕ on the preview closes it (SB-11, #225): kept in this browser for every script (`timeline-preview`, 'closed'), so
  it stays closed when playing again, until Show preview (`.show`, in `.top`, whenever it is closed, SB-25; blue text with a picture icon, styled
  like Fold, #333).
  Folded with it closed, no pictures are made. The time in its bar never wraps (it ellipsizes): with ✕ the bar of the
  small upright preview wrapped, made it taller and ran it under the top bar in a short window.
- `readOnly` (Review): no panel and no choices; a click on a block comments on its row (`onComment`; a hold or
  placeholder on the row before), saved with `on: 'timeline'`.
- Wide / Upright (SB-3) is the script's (front matter `shape`, through `onShape`), not this browser's: the video export
  and EX-19's collages follow it. Upright, the preview is 9:16 and a collage stacks its pictures; four in a collage are a 2×2 grid either way (lib/collage.ts), on the block too.
  Not shown in Review (read only).
- `drawerH` (from `use:room`) is passed to the preview so the big one stays above the drawer; its first place is
  above the drawer's right end (`end`).
- A click on a block always brings its row into view (`onShow`), since the drawer never leaves the screen; SB-2's
  "↑ Go to the row" went with it.
- `selected` is shared with Write's bars (`TimelineBar.svelte`): picking a hold on the timeline opens its bar's
  editor in the script too.
- A row's clip longer than the row (SB-20) is drawn by `ClipBar.svelte` on the video's own tile (SB-21): never a band
  on the next row (it read as that row's clip). The row waiting for it is the hold block with `clip`, drawn as the
  video's still, faded and hatched; a click on it picks the row.
- The panel's small pictures are this file's `picture` snippet, passed to `TimelinePanel.svelte`, so they keep this
  file's styles (stills, the ▶ chip, the grey stand-in); the panel only sizes them, with `:global` under `.mini`.
- SB-23: the Text switches (`PreviewText.svelte`) show in Write and Review alike (unlike Wide / Upright); the on-screen
  text is `title` and the dialogue's words `words` here (both at once since SB-26); the dialogue's time is read every frame from `player.now` (`soundAt`)
  while that row plays, else `into`;
  the 100 ms tick missed short words under load. Since SB-24 it sits in the View panel (`TimelineView.svelte`).
- The preview's videos come from `kept.urls` (PF-22, lib/videokeep.svelte.md), kept while the script is open; only
  pictures come from `readPictures`, whose URLs are emptied when its effect stops. `data-videos-kept` counts the copies
  (tests).
- It tells the cache which videos to copy (`want`, CR-5): the one on show and the next ones in the script, 3 in all
  (`soon`), and none while folded with no preview on show.
- Waveforms (AR-5) are asked for only for takes in view or a view's width either side, 150 ms after the view last
  moved, and never before the tracks were measured (`viewKnown`): on opening, the view is read before the zoom fits,
  when every take looks in view, and all were decoded.
- PB-1: playing, `into` is the player's `smooth` clock read every frame (`frame`, with its row, so a reading from the
  step before never counts for the new one); paused, the player's `elapsed`. `shotOf(block, t)` is what a block shows
  t seconds in, `nextCut` where the next cut falls, and `upcoming` (that shot, with its `at`) goes to the preview to be
  made ready under the one on show. Both keys are strings so the preview's layers change only at a cut.
- The playhead (`headTime`) playing is the same every-frame reading (`now.start + into`), never `player.time`, which
  moves on the player's 100 ms tick: ten steps a second (Kiva, 2026-12-10: "the play bar isn't moving smoothly").
- A block an earlier row's clip covers is asked through `coveredAt` (lib/timeline.md), never `t < covered.seconds`:
  one covered wholly shows the clip to its very end, and `nextCut` skips its own shots (Kiva saw its picture flash).
- A video that ends before its turn (Kiva, 2026-12-10) is marked by `ClipEnd.svelte`, one per `clipEnds` entry, beside
  the ClipBars; both read the clip's edited length through `clipOf`.
- A block's right-click menu is `blockActs` (AR-7b, lib/acts.md): Play from here, Show its row, in Review Comment on this row,
  and Remove for a hold or a placeholder. A click on a block is unchanged (the user's pick 7A).

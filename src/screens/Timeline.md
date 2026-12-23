# `src/screens/Timeline.svelte`

The storyboard timeline (SB-1, board 63), in a drawer at the bottom of the screen (SB-4, board 76) in Write and Review: a ruler, the sections, the rows with their
pictures (sequence or collage, or the On screen words on a grey card), holds and placeholders, and the voice-over as
a waveform (a dashed "no take" bar for read time). A click picks a block: its row lights up and the panel below
(`TimelinePanel.svelte`) offers its pictures, Sequence or Collage, + Add a picture (only for the timeline), + Hold or + Placeholder, and
▶ Play from here; a hold or placeholder gets its seconds and words, and ✕ Remove.

- **Used by:** `screens/Write.svelte`, `screens/Review.svelte` (read only). The playing preview is
  `TimelinePreview.svelte`, the picked block's panel `TimelinePanel.svelte`, and the push past the bottom that opens
  the drawer `lib/drawerpush.ts` (SB-5); its View button `TimelineView.svelte` (SB-24: Speed, Text, Wide / Upright). **Tests:** `tests/e2e/timeline.spec.ts`; `screens.spec.ts` (the drawer open and folded, in Write and Review).
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- `outlined` is the tracks' `pointed` given to the preview and its boxes, less a clip picked (not pointed at) while
  the playhead is outside its time: no outline, no handles then (Kiva 2026-12-19, KP-88).
- DR-2: the preview's pencil and "Show 0:12" are lib/framedraw.svelte.ts (made here, read its note); the plugins it
  offers are the ones added (`plugging.at.all`), in Write and Review alike.
- Filling the window (Full, Big preview, Storyboard), a click on the bar or its blue arrow goes back to the drawer
  (Kiva 2026-12-18: it did nothing there); in the drawer it folds and unfolds. Fold itself shows only in the drawer.
- "Loading videos for smooth playing" sits inside the bar's button, beside the length (KP-44 B), so View, zoom and
  Fold never move when it comes and goes. A status inside a button isn't read out, so the words are said from a
  hidden `role="status"` beside the button, and the shown one is `aria-hidden`.

- RL-3 (2026-12-11, nothing on screen changed): this file is the drawer, its bar, the pictures and waveforms, and the
  preview's two places. The open drawer's tracks are `TimelineTracks.svelte`, the strip `TimelineStrip.svelte`; the
  playhead (`lib/playhead.svelte.ts`), the tracks' scroll and follow (`lib/timelinescroll.svelte.ts`) and what the
  preview shows (`lib/previewhost.svelte.ts`) are classes made here, given this file's values as getters, so they
  outlast folding (zoom, the view box and the waveforms did before too). A new job goes in the file it belongs to,
  never back here.
- `byId` and `numbers` are made again only when rows are added, deleted or moved (`order`, CR-4): new maps on every
  key made all 300 blocks work out their text again. Still open (for stage 7's player): each key tears down and
  remakes the blocks' picture parts, about 13 ms on 300 rows with the drawer open.
- Mostly a view: every choice goes into the row's `Timeline:` line through `onTimeline` (or its Files through
  `onFiles`), so it saves, merges and shows in History like any edit. Never keep timeline state anywhere else.
- Lengths come from `layout` (`lib/timeline.ts`) with `rowLength` (`lib/voice.svelte.ts`), as Play the script and
  the Resolve / Premiere export: the take's length, else the read time at the speaking speed. A row with neither is left off.
- It opens at `fitZoom` (issue #243: a long timeline opened whole was unreadable), measured by `use:fit` the first
  time the tracks show; once set (or zoomed by hand) it isn't refitted, so editing or folding never jumps the zoom.
  It measures in a ResizeObserver's first call (from its entry), never as the tracks are made (screens.md, RL-3a).
- Pictures and waveforms are only made once the timeline comes near the screen (`use:near`, as AP-39): made at
  once, they slowed opening a script enough to fail tests under load.
- PB-11: the preview's pictures are drawn by `lib/shotstage.ts` (Pixi.js); Timeline only fetches that file ahead, in
  a quiet moment once the script has pictures, and starts its renderer there too (`warm`, AR-10l), so the first Play
  or unfold doesn't wait on it; the effect's clean-up gives an untaken one back (`cool`), or the left script stayed in memory.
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
- The tour (SB-7) opens the drawer for its timeline step through the window's `tour-drawer` event and folds it again
  after, only if it opened it (`byTour`); not remembered. Folding or opening by hand clears `byTour`.
- The drawer only follows along (TL-2c, Kiva's pick 2026-12-21 "In Full only"): `.body` is as tall as its tracks and
  one line (at most half the screen, then it scrolls), in Write and Review alike, so Write keeps most of the window.
  Changing a clip happens in Full: a clip on top picked in the drawer (its strip, a Now chip, its box on the
  preview) stays picked there, and the drawer's line offers "Change it in Full" (TL-2d, Kiva 2026-12-21: no jump;
  TL-2c had an effect on `insetPicked` that went to Full at once). Back in the drawer from Full, it and the picked
  line are let go. The tracks scroll inside `.body`, never
  the section: overflow on the section would clip the preview above it. It was one fixed height before (half the
  screen, "Steady drawer", plus the open clips on top's room): a picked clip left about one and a half script rows.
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
- The bar's help line ("from the takes, read time where there is none", Review's "click a block…") is the total's
  `title` (SB-25), not grey text in the bar.
- "Wheel zooms · Shift+wheel scrolls" left of − + (HP-5, the `wheel-zoom` helper, `.wheel-words`): `flex: 1 1 0`, so it
  takes only room that is free, never wraps the line or pushes − +, and is cut with … when there is none.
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
- ✕ on the preview closes it (SB-11, #225): kept in this browser for every script (`timeline-preview`, 'closed'), so
  it stays closed when playing again, until Show preview (`.show`, in `.top`, whenever it is closed, SB-25; blue text with a picture icon, styled
  like Fold, #333).
  Folded with it closed, no pictures are made. The time in its bar never wraps (it ellipsizes): with ✕ the bar of the
  small upright preview wrapped, made it taller and ran it under the top bar in a short window.
- Wide / Upright (SB-3) is the script's (front matter `shape`, through `onShape`), not this browser's: the video export
  and EX-19's collages follow it. Upright, the preview is 9:16 and a collage stacks its pictures; four in a collage are a 2×2 grid either way (lib/collage.ts), on the block too.
  Not shown in Review (read only).
- `drawerH` (from `use:room`) is passed to the preview so the big one stays above the drawer; its first place is
  above the drawer's right end (`end`).
- `selected` is shared with Write's bars (`TimelineBar.svelte`): picking a hold on the timeline opens its bar's
  editor in the script too.
- The preview's videos come from `kept.urls` (PF-22, lib/videokeep.svelte.md), kept while the script is open; only
  pictures come from `readPictures`, whose URLs are emptied when its effect stops. `data-videos-kept` counts the copies
  (tests).
- Waveforms (AR-5) are asked for only for takes in view or a view's width either side, 150 ms after the view last
  moved, and never before the tracks were measured (`viewKnown`): on opening, the view can be read before the zoom fits,
  when every take looks in view, and all were decoded.
- PB-26: the reversed clips two shots ahead (`host.backSoon`) are opened early (lib/backwards.md `early`), with the
  URLs the preview plays from; all closed as the timeline goes.
- TL-1 (Kiva's picks 2026-12-17): drawer, Full or Big preview, since TL-3 Full with its preview grown (`shownAs.look`; `shownAs`, lib/shownas.svelte.md; the switch
  screens/TimelineLayout.md). Filling the window is a class on the section (`position: fixed`, `--z-full`, over the top
  bars and side tabs; windows, menus, messages and the tour stay over it), never a second timeline. Its margins are
  `!important` because use:fullWidth and use:pinDown keep writing inline ones. Filling, `use:room` writes 0 for
  `--drawer` (Undo and the messages sit at the screen's foot) and Fold and the bar's click don't fold.
- SB-31 (Kiva's pick A, https://claude.ai/artifact/D1xFmugzG1XtM9xbbAMBM8): away from 1× (and only where something
  can play), `.watch` beside `.sum` says how long the script takes to watch, `clock(total / playback.rate)`, open or
  folded. `.sum` itself stays the script's own length, as the ruler, Play's clock and the exports do. Tests:
  `tests/e2e/speed.spec.ts`.
- Step 7 (AS-30d): the boxes on the preview (`grabs`, lib/grabs.ts) and the one with handles (`grabbed`): a clip on top's place key, kept while its panel is open, or `place:<n>` for the picked collage row's place, let go when another block is picked. The file is at its 400-line ceiling: new preview logic goes in lib/grabs.ts.
- Use as (AS-31a, Kiva 2026-12-16, lib/swap.ts): `swapClip` is the one place that writes a swap (`swapIn`, then `onFiles` once: one Undo step) and picks the clip where it went: its strip on top, or the row's panel; `swapsFor` gives every menu its ways (none in Review).
- Picking Full or Big preview clears "opened by scrolling" (`auto`), or ArrowUp, PageUp or Home folded it while Full
  hides Fold, and only Esc or ` got out (KP-64, `unfold` in `ShownAs`'s hooks).
- A splat's block shows its view (GS-1, `SplatSmalls`, lib/splatsmall.svelte.md), merged into `small`.
- Open, the bar's title part (`.foldbar`) takes its width from its words (`flex-basis: auto`), not the folded strip's
  320 px: a flex line wraps by the parts' starting widths, so 320 px wrapped View and Fold onto a second line in
  Review's narrower timeline once the switch had four layouts (BD-2), and View's panel opened off the page's left.

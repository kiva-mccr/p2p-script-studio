# `src/lib/playhead.svelte.ts`

The timeline's playhead (RL-3, out of `Timeline.svelte`): `now` (the block under it), `into` (seconds into it) and
`headTime`, read every frame while playing; dragging its dot or the ruler (`grab`, `move`, `drop`, `nudge`), and the
folded strip (`reachDown`, `reachMove`, `reachUp`, `reachLeave`, `peek`, `scrub`, `barKey`, `swallowed`).

- **Used by:** `screens/Timeline.svelte` (made there), `TimelineTracks.svelte`, `TimelineStrip.svelte`. **Tests:**
  `tests/e2e/timeline.spec.ts`, `play.spec.ts`, `playguard.spec.ts`.

## Rules and pitfalls

- Made while the Timeline is being set up, never later: its effects (the every-frame reading, dropping a drag when
  play stops) belong to that screen. The Timeline's values come in as getters, one per value (as lib/playing.svelte.md).
- History's player (HI-7, screens/HistoryPlayer.md) makes one with no tracks (`box: undefined`): nothing drags it there.
- It needs the tracks' box from `TracksScroll` (`box`, `scrollTo`) for the drag's edge scroll; the scroll needs
  `headTime`, `now` and `drag` from here: the Timeline passes both as getters, so neither is read before both exist.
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
- The playhead drags (SB-12, #207, board 80), playing or paused (`player.started`): its dot (`.grip`, a 32 × 26 button
  round a 14 px dot) sits in the ruler's top band, above its times (the user: never on them); the ruler is 32 px for it.
  A press on the dot or the ruler grabs it (pointer capture), pausing while held; it works stopped too (AU-13, the
  player then waits there, paused, `player.cue`); `drag` holds the time meanwhile, and `now`,
  `into` and `headTime` follow it, so the preview shows what's under it. Near the box's sides (`EDGE`) a rAF loop
  scrolls the tracks; the time is taken from the pointer clamped to the box, so the head stays at the edge. Let go:
  `player.cue` moves there, and it plays on only if it was playing when grabbed (AU-13; it used to always play).
  Stopping while held (`heldStarted`) drops the drag.
- RL-3a: the drawer folding or opening mid-drag (the tour, SB-5's push and scroll-up) removes what held the pointer, so
  no let-go ever comes: an effect on `hidden` ends a held drag there as a let-go (`drop`, or `#letGo` for the strip,
  once: `#ending`), and clears the strip's label (`peek`). Opened mid-strip-drag, the button is still down over the bar:
  the swallow lasts to the real pointerup, or its click would fold the drawer again. `grab` refuses while folding.
  The ruler only goes once its 150 ms slide has run, so a test must wait for `.body` to go before letting go.
- PB-1: playing, `into` is the player's `smooth` clock read every frame (`frame`, with its row, so a reading from the
  step before never counts for the new one); paused, the player's `elapsed`. What the preview makes of it (`shotOf`,
  `nextCut`, `upcoming`) is lib/previewhost.svelte.md.
- The playhead (`headTime`) playing is the same every-frame reading (`now.start + into`), never `player.time`, which
  moves on the player's 100 ms tick: ten steps a second (Kiva, 2026-12-10: "the play bar isn't moving smoothly").

# `src/screens/TimelineStrip.svelte`

The thin strip of the whole script (RL-3, out of `Timeline.svelte`): folded, in the drawer's bar, a drag along it
moves the playhead (SB-28, `Playhead`'s `reach…`); open, the tracks' scroll bar under them (#336, `TracksScroll`).

- **Used by:** `screens/Timeline.svelte` (folded), `screens/TimelineTracks.svelte` (open). **Tests:**
  `tests/e2e/timeline.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Its `.head` rule has no colour of its own: `.strip .head` gives it, so the screens' colour count doesn't grow.
- Folded, it sits inside the bar's button (`.foldbar`): a plain click is the bar's and folds or unfolds; the click
  after a drag is swallowed by `Playhead.swallowed()`.
- Open, the strip (`.strip.open`, `role="scrollbar"`) is the tracks' scroll bar, under them in
  `.slider` with ◀ ▶ (`.step`) at its ends (SB-18, #336, board 92); `.scroll` hides the browser's own bar
  (`scrollbar-width: none`), so Shift + wheel and trackpads still scroll it. Sections (`.mark-s`) sit above the blocks
  (`.mark-b`); `.view` boxes the part in view (SB-9, #245): `use:inView` measures `.scroll` on scroll and on resize of
  it and of `.tracks` (zoom changes the tracks' width, not the box's). Picked blocks are `.on` there; the playhead only
  while playing. A press inside the box drags it from where it was held, elsewhere centres it there; letting go, ◀ ▶,
  ← → and Home / End call `showMiddle`, which brings the row in the middle of the view into the script's view
  (`onShow`), never while playing (Play moves the page itself). Its marks are `pointer-events: none`, so the press
  measures against the strip.

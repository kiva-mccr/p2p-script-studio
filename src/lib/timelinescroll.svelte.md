# `src/lib/timelinescroll.svelte.ts`

The timeline's tracks sideways (RL-3, out of `Timeline.svelte`): the box round the part in view (`view`,
`viewKnown`, `inView`), the tracks' box (`tracksBox`, `box`, `scrollTo`), the strip as their scroll bar (`press`,
`slideMove`, `letGo`, `step`, `stripKey`) and the follow that keeps the playhead in view while playing.

- **Used by:** `screens/Timeline.svelte` (made there), `TimelineTracks.svelte`, `TimelineStrip.svelte`, and
  `lib/playhead.svelte.ts` (the drag's edge scroll). **Tests:** `tests/e2e/timeline.spec.ts`, `scrollbar.spec.ts`.

## Rules and pitfalls

- Made while the Timeline is being set up: the follow's effect is the Timeline's. `view` outlasts folding, as before.
- KP-40: `inView` measures the tracks' own width (the box's first child), never the box's `scrollWidth`: a block's
  hover text near the end hung past the tracks for a moment, and the strip kept that width, ◀ ▶ on, till a scroll.
- `inView` measures only in its ResizeObserver's calls (the first comes before the first frame) and on scroll, never as
  the tracks are made (screens.md, RL-3a: they are made again on every unfold). The strip folded while pressed goes
  before its let-go: `tracksBox`'s destroy drops the press (`#held`), or a hover after unfolding would slide the tracks.
- `EDGE` (40 px) is shared with the playhead's drag: the follow keeps the head that far in from the right.
- Playing, the tracks follow the playhead a page at a time, unless scrolled by hand in the last `OWN` ms: only a
  wheel or touch on the box, or the strip and ◀ ▶ under it (#336), count, never a scroll event (focusing the dot
  scrolls too). `ownAt` starts at -Infinity: `performance.now()` counts from the page's load, so 0 blocked following for the
  first 5 s. The browser scrolls for a wheel before the page hears it, so the follow could pull the tracks back first
  and the wheel then held them there (timeline.spec failed in CI, 899 for 0): a scroll the follow didn't make waits
  `SETTLE` ms (300) before it follows again.

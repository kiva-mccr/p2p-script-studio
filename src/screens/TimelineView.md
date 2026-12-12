# `src/screens/TimelineView.svelte`

The timeline bar's View button (SB-24, mock-up agreed by the user, pick A, 2026-12-07): the controls set once in a
while (Speed, the Text switch, Wide / Upright) fold into one small panel, so the bar keeps only the time, zoom, View and
Fold. Closed, the button names whatever isn't at its usual setting ("View · 1.50× · Upright").

- **Used by:** `screens/Timeline.svelte` (open, with something on it). **Tests:** `tests/e2e/timeline.spec.ts`,
  `tests/e2e/speed.spec.ts`, `tests/e2e/video.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The panel opens upwards, over the script: the drawer sits at the bottom of the window, so below would run off it.
- A click anywhere outside it, or Esc, closes it; Esc while typing a speed (Speed's `.value` box) only drops what was
  typed and leaves the panel open.
- Review passes no `shape` (no choices there): Video shape isn't in its panel, Speed and Text are. Speed shows only
  with `canPlay`, and a speed other than 1× is named on the button only then.
- Tests open it with the button named /^View/ before using Speed, Text or Video shape.

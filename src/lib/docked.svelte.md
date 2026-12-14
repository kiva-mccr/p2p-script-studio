# `src/lib/docked.svelte.ts`

How far the side docks (Planning, Comments, Wiki, left or right) reach in from each edge of the window, so the big
floating preview keeps clear of them (Kiva's pick 2026-12-14, mock-up https://claude.ai/artifact/GHh4JfBRtTTJZfckzim8HS):
`docked.left` and `docked.right`, px, kept up to date as a panel opens, folds, grows wide or the window is resized.

- **Used by:** `screens/SideDock.svelte` (`{@attach docked.track(side)}` on the box a side draws),
  `screens/TimelinePreview.svelte` (the big preview's room). **Tests:** `tests/e2e/layers.spec.ts`.

## Rules and pitfalls

- A side is either its open panel or its folded tabs, two boxes: the one attached last owns the side, so the other
  one going away never sets it back to 0 (Svelte may make the new box before it removes the old one).
- Measured as drawn (`getBoundingClientRect`), not from the panel's 380 px: grown wide, a panel reaches the middle
  of the window with a negative margin, and the folded tabs are their own width.

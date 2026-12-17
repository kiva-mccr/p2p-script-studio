# `src/lib/linewrap.ts`

Where a wrapping line of boxes starts each new line, for the ↳ mark at the start of a wrapped line in the row panel's
picture line (AS-31c, Kiva 2026-12-16 21:42Z: no mark at a line's end, only at the next one's start).

- **Used by:** `screens/PictureLine.svelte`. **Tests:** `tests/unit/linewrap.test.ts`, `tests/e2e/timeline.spec.ts`.

## Rules and pitfalls

- Measured, never estimated from names or counts (Kiva's ask): the boxes' `offsetTop`, read in a ResizeObserver's
  call (screens.md: never a size while the screen is being made). A box's own wrapping changes the line's height, so
  the observer hears it.
- The marks go in a gutter that shows only once the line wraps, so they can't change how it wraps back: with the
  gutter it wraps only if it already did.
- The node is watched by its border box: the gutter is padding, so showing it doesn't call the observer again
  (a content box would, the "ResizeObserver loop" error).
- A box starting more than 4 px lower than the line's first starts a new line: chips and boxes of slightly other
  heights on one line are not a wrap.

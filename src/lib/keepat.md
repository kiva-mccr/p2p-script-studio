# `src/lib/keepat.ts`

Keeps the timeline's tiles still while the stack of clips on top grows or shrinks its room above them (AS-26; was
`holdstill.ts`, a frame-by-frame hold while the room animated, until Kiva's "Steady drawer" pick, 2026-12-16):
`keepAt(el, top)` scrolls the nearest scrolling box, else the page, so `el`'s top is back where it was.

- **Used by:** `screens/InsetStack.svelte`. **Tests:** `tests/e2e/inset.spec.ts` ("the tiles holding still",
  "the tiles never move").

## Rules and pitfalls

- Measure `top` in an `$effect.pre` (before the change is in the page) and return `keepAt`'s stop from it. It works
  from the second `requestAnimationFrame` on (before that frame is drawn): after `tick()` was too soon, as the drawer's
  height (`lift`) arrives a turn later through two bindings, and in the first frame lib/pindown.ts has yet to put a
  short page's drawer right. Never while the tracks are being made (rules/screens.md).
- Mostly it has nothing to do: the drawer grows upward by the stack's room (`lift`, Timeline.svelte). It matters where
  the drawer rests at the page's end of a short script: lib/pindown.ts changes the page's room in a ResizeObserver,
  after the frame's callbacks: a scroll in that first frame came on top of it and showed the tiles a line off.
- The room has no height animation any more (the old holdStill held the tiles a frame at a time while it grew, and
  jumped about a line on a busy computer).

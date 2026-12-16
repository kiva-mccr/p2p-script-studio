# `src/lib/layers.ts`

The places of the clips on top as layers (AS-29b, Kiva 2026-12-16: "reorder the positions and custom position lines
from top to bottom so that you can have things stacked on top of each other but still usable"): the front matter's
`layers: [at 40% 50% size 30%, top left small]`, front first (`readLayers`, `withLayers`), and a place read back from
its key (`placeFrom`, the inverse of lib/timeline.ts `placeKey`).

- **Used by:** `lib/insetstack.ts`, `lib/editxml.ts`, `screens/Timeline.svelte`, `screens/Write.svelte`.
  **Tests:** `tests/unit/inset.test.ts`, `tests/unit/insetstack.test.ts`, `tests/unit/everyfeature.test.ts`.

## Rules and pitfalls

- Words that are no place are left out when read, and a place twice is kept once; an empty list writes no line.
- The order itself is lib/timeline.ts `placeOrder(insets, layers)`: listed places at the back, front first, the rest
  in front of them in the order first used. Every place that stacks clips passes the script's layers to it.
- A box set by hand is kept inside the frame (`freeBox`), so `at 90% 95% size 30%` reads as `at 70% 70% size 30%`.

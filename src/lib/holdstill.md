# `src/lib/holdstill.ts`

Keeps the timeline's tiles still under the pointer while the stack of clips on top grows or shrinks its room above
them (AS-26; out of screens/InsetStack.svelte for AS-29b): `holdStill(el)` moves the nearest scrolling box, else the
page, by as much as `el` moved, a frame at a time for 0.4 s.

- **Used by:** `screens/InsetStack.svelte`. **Tests:** `tests/e2e/inset.spec.ts` ("the tiles holding still").

## Rules and pitfalls

- Call it from an `$effect.pre` when the stack's open state changes, never while the tracks are being made: it reads
  a size at once (rules/screens.md).

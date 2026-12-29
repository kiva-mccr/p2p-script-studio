# `src/screens/StackHead.svelte`

The open stack of clips on top's header (AS-29, AS-29b; out of InsetStack.svelte): the chosen line with ↑ ↓ (× when
it holds no clips) at the left; Add (`InsetAdd`) and × Close at the right.

- **Used by:** `screens/InsetStack.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- No "+ Line placed by hand" (Kiva's ask, 2026-12-17: "Remove the line placed by hand button"). A line placed by
  hand comes from a clip whose box is dragged on the preview, or from the script's `layers`.
- No Pin (Kiva's pick, 2026-12-16): the stack no longer closes when the pointer leaves, so there is nothing to pin.
- It stays on the page while the stack is closed, only hidden: Add's menu is drawn on `<body>` and its file comes back
  after the stack may have closed (`adding`, bound by the stack, keeps it open meanwhile).
- The chosen line's buttons are here, not on the line's name: a clip at a line's start covers its name.
- `always` (TL-2b, Full, its preview small or grown): no Close; "Clips on top" at the left while no line is chosen.

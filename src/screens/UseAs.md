# `src/screens/UseAs.svelte`

Use as: a clip's swap between the row's pictures (its own place in the collage, joined to a place, the row's sequence)
and the clips on top (Kiva 2026-12-16; picks on https://claude.ai/artifact/BjUKe7nm4uyMfsZuWmCRtB: Use as and drag,
"stays where it was"). `AddMenu` small, the style Kiva asked to use more.

- **Used by:** `screens/InsetPanel.svelte` (a clip on top), `screens/TimelinePanel.svelte` (a row's pictures).
  **Tests:** `tests/e2e/swap.spec.ts`, `tests/unit/swap.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- It changes nothing itself: `onSwap` goes up to Timeline.svelte's `swapClip`, which writes the row (lib/swap.ts).
- Its ways are the same list as the clip's right-click "Use as: …" (`swapActs`), never a second list.
- No ways (a clip whose file another clip on top also uses, Review): no button.

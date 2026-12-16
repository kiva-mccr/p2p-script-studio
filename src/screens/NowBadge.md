# `src/screens/NowBadge.svelte`

The "Now at the playhead" badge (AS-29, Kiva's pick 2026-12-16; out of InsetStack.svelte): while the stack of clips
on top is closed, beside the playhead, a chip (its still) for each clip on show there, front first (lib/insetstack.ts
`showingAt`). A click picks the clip and opens the stack; pointing at one outlines its box on the preview.

- **Used by:** `screens/InsetStack.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Past 80% of the tracks it sits on the playhead's left, so it never runs off the end.

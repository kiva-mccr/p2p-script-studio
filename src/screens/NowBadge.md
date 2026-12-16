# `src/screens/NowBadge.svelte`

The "Now at the playhead" badge (AS-29, Kiva's pick 2026-12-16; out of InsetStack.svelte): while the stack of clips
on top is closed, on the ruler just right of the playhead's red dot (Kiva, 2026-12-16: easier to see than on the
Pictures track), a chip (its still) for each clip on show there, front first (lib/insetstack.ts
`showingAt`). A click picks the clip and opens the stack; pointing at one outlines its box on the preview.

- **Used by:** `screens/TimelineTracks.svelte` (beside `.grip`; a pick and a point go through `InsetStack`'s `pickNow` / `pointNow`). **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Past 80% of the tracks it sits on the dot's left, so it never runs off the end.
- Its `top` and 12 px gap are measured from `.grip` (TimelineTracks): move one, move the other.

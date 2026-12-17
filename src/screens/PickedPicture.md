# `src/screens/PickedPicture.svelte`

The picked picture in the row panel's bar, under its picture line (AS-31b, Kiva's go 2026-12-16 22:50Z, mock-up
https://claude.ai/artifact/CEYc4XzQaMAtni8PCqsqf4): a dot in its place's colour, its name and what it is now ("Place 1,
plays 2 of 3 in turn", "fills the row", "left out of the timeline"), In the timeline, and Use as with only its ways
(Kiva called the old every-picture Use as "in no way usable"). Its own file so TimelinePanel.svelte stays under its size ceiling.

- **Used by:** `screens/TimelinePanel.svelte`. **Tests:** `tests/e2e/timeline.spec.ts`, `tests/e2e/swap.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It keeps nothing: In the timeline is `onToggle` (TimelinePanel's `toggle`, the row's `without`), Use as `onSwap`.
- A left-out picture has no Use as (swap.ts can't move what isn't shown).
- The name is the script's: `data-hide` (Feedback's Cover).

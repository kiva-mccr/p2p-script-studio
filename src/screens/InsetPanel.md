# `src/screens/InsetPanel.svelte`

The picked inset clip's panel (AS-22), shown under the tracks in place of a block's panel: its name and length, which
row it starts in, its corner (four) and size (S, M, L: Kiva's pick "corners now, free drag later", 2026-12-14),
"Back to its own length" after a trim, "Show its row" and Remove. Its cut, speed and crop are its Files line's, set in
its row's Edit window.

- **Used by:** `screens/TimelineTracks.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It changes nothing itself: each button calls the tracks' handler, which writes the row's Timeline line.

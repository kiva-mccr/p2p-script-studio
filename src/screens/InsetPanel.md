# `src/screens/InsetPanel.svelte`

The picked inset clip's controls (AS-22), at the foot of its row's "On top of the picture" section (AS-26): its
place's number, name and length, its corner (four) and size (S, M, L: Kiva's pick "corners now, free drag later",
2026-12-14), "Back to its own length" after a trim, Edit… and Remove. Its cut, speed and crop are its Files line's,
set in its own Edit window.

- **Used by:** `screens/OnTopPanel.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It changes nothing itself: each button calls the tracks' handler, which writes the row's Timeline line.
- Kiva (2026-12-14, before Wednesday's rework): the first line also holds the delay (`from`, a number box, applied on change, rounded to a tenth), the tick box "a clip running on ends" (unticked writes `over run-on`), Edit… (TimelineTracks opens `EditClip` on the clip's Files line: `insetEdit`, `withInsetEdit`), and Remove as an icon, so the panel gets no new line.
- AS-25: the frame (`PlaceFrame.svelte`) puts the clip anywhere; a corner or size button takes it back to a common place (the tracks clear `box`; a place set by hand keeps no size, so the corner comes back medium). "Placed by hand" shows while `box` is set.
- AS-26: the frame and "Show its row" left it: the frame is the section's (`OnTopPanel.svelte`), and its row is the
  picked row already.

# `src/screens/InsetPanel.svelte`

The picked inset clip's panel (AS-22), shown under the tracks in place of a block's panel: its name and length, which
row it starts in, its corner (four) and size (S, M, L: Kiva's pick "corners now, free drag later", 2026-12-14),
"Back to its own length" after a trim, "Show its row" and Remove. Its cut, speed and crop are its Files line's, set in
its row's Edit window.

- **Used by:** `screens/TimelineTracks.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It changes nothing itself: each button calls the tracks' handler, which writes the row's Timeline line.
- Kiva (2026-12-14, before Wednesday's rework): the first line also holds the delay (`from`, a number box, applied on change, rounded to a tenth), the tick box "a clip running on ends" (unticked writes `over run-on`), Edit… (TimelineTracks opens `EditClip` on the clip's Files line: `insetEdit`, `withInsetEdit`), and Remove as an icon, so the panel gets no new line.
- AS-25: the small frame (`PlaceFrame.svelte`) puts the clip anywhere (`onBox`); a corner or size button takes it back to a common place (the tracks clear `box`; a place set by hand keeps no size, so the corner comes back medium). "Placed by hand" shows while `box` is set.
- AS-27 (unification step 1): a clip whose own length reaches past its row's end (`past`) shows the row clip's choice, the same buttons and words (`RunOn.svelte`), runs or stops (a clip on top can't make its row wait); `onStops` writes ` stops`. Remove's hover text no longer names the retired inset track.
- Step 4: its Timing line is `ClipTiming` (Speed | Length | Fit its turn); `edit` and `raw` come from the tracks.

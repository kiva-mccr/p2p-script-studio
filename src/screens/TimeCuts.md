# `src/screens/TimeCuts.svelte`

Cut at a time (AS-28, unification step 2, Kiva's go 2026-12-16; Kiva 2026-12-14: "sequence via a duration marker as
well as words"): in a row's panel, under Cut on a word, its sequence as a bar the row's length, a part for each picture
(numbered as in the row) and a line where each picture after the first starts. Drag a line, or focus it and press ← →
(a tenth of a second; Shift, a whole second), to start that picture at a time. A cut at a time is a solid line with a
dot; one on a word or an equal share is dashed. Delete on a cut at a time takes it off.

- **Used by:** `screens/TimelinePanel.svelte` (which writes: lib/timeline.ts `moveCut`, `at` in the row's Choices).
  **Tests:** `tests/e2e/timeline.spec.ts` (AS-28), `tests/unit/timeline.test.ts` (`moveCut`, cuts at a time).
- **Tour:** none.

## Rules and pitfalls

- The bar draws the layout's turns (`shots`), never its own sums, so it shows what plays.
- A line stays a tenth of a second from the lines around it; the change is written once, on letting go.
- Dragging a line from a cut on a word takes that word cut off (`moveCut` finds it by rank among the untimed lines).
- Step 5: snaps with the timeline's one rule (lib/snaps.md): `NEAR_PX`, Alt exact, a dashed blue guide.

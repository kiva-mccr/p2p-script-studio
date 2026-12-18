# `src/screens/RunOn.svelte`

What a clip longer than its row does, as one row of buttons with the same words wherever a place offers it
(unification step 1, Kiva's go 2026-12-16: "any place can run under the next rows"). A row's clip offers all three
(runs, waits, stops: `clip runs` / `clip waits`, the default unwritten); a clip on top offers runs (its default, as since
AS-22) and stops (` stops` on its `inset` part); since SW-2 a clip on top shows it only under Fit its turn (ClipTiming), its own end line taking the rest. `CLIP_NAME` (module) is the one set of words; ClipBar's menu uses it too.

- **Used by:** `screens/TimelinePanel.svelte` (a row's clip), `screens/ClipTiming.svelte` (a clip on top fitting its turn).
  **Tests:** `tests/e2e/timeline.spec.ts` (SB-20), `tests/e2e/inset.spec.ts` (step 1); `tests/unit/inset.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- Only the words and the buttons: each caller says what the choice means for it (its help line) and writes it.
- SW-2: drawn as ready-made stitch chips (pills, purple when on), as a clip on top's end line; the row's panel lists them Stop, Run on, Waits (the mock-up's order).
- Its group's name is the same everywhere ("When it is longer than its row"), so tests find it in either panel.

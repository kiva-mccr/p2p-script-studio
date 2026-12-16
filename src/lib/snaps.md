# `src/lib/snaps.ts`

The timeline's one snapping rule (clip unification step 5, Kiva's pick 2026-12-16): a row's length (RowLength), a cut
at a time (TimeCuts) and a clip on top (InsetStack), dragged, land on the same points within `NEAR_PX` (8 px): rows'
edges, the playhead, the cut markers and clips' ends. Alt drags exactly. A dashed blue line shows the point.

- **Used by:** `screens/TimelineTracks.svelte` (the points, with the clips on top's ends: `allSnaps`), `screens/RowLength.svelte`,
  `screens/TimeCuts.svelte` (through TimelinePanel, made relative to the row), `screens/InsetStack.svelte`.
  **Tests:** `tests/unit/snaps.test.ts`, `tests/e2e/snaps.spec.ts`.

## Rules and pitfalls

- Never spoken words (Kiva 15:47Z): a cut on a word stays a cut on a word, but dragging never snaps to one.
- A dragged thing never snaps to where it already is (its own line, its own end): each caller leaves that point out.
- A new draggable thing on the timeline takes these points and `NEAR_PX`, never a list or distance of its own.

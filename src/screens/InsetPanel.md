# `src/screens/InsetPanel.svelte`

The picked inset clip's panel (AS-22), shown under the tracks in place of a block's panel: its name and length, which
row it starts in, its spot (nine, step 7) and size (S M L Full), its timing (ClipTiming, SW-2), "Show its row" and
Remove. Its cut and crop are its Files line's, set in its row's Edit window.

- **Used by:** `screens/TimelineTracks.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- SW-2 (Kiva's go 2026-12-18): its timing is one list under Where and Size, `ClipTiming.svelte` (Its start: the
  delay, With its row / After the clip running on, Stitch to…; Its end: the ready-mades and Stitch to…). The delay,
  the "a clip running on ends" tick box, "Back to its own length", the run-on line and the Stitches line folded into it.
  `runOn`: whether a clip runs on under its row now (TimelineTracks reads its block's `covered`).
- It changes nothing itself: each button calls the tracks' handler, which writes the row's Timeline line.
- Kiva (2026-12-14, before Wednesday's rework): the first line holds Edit… (TimelineTracks opens `EditClip` on the clip's Files line: `insetEdit`, `withInsetEdit`), and Remove as an icon, so the panel gets no new line.
- Step 7 (AS-30d, panel arrangement B, Kiva 16:40Z): under the first line, fixed columns, Where | Size (Timing moved under them in SW-2). Where: nine spots (`lib/spots.ts`), the word "Custom" (amber, `data-place-free`) and an outline of the real box between them, and H, V. Size: `PlaceSize`. A spot is an anchor kept by place while the panel is open, so S M L Full keep it. Every change goes out as a place (`onPlace`), in the old words where they say it (`placeOf`). No small frame (Kiva 16:08Z): the box is dragged on the big preview.
- Fit its turn (Kiva 18:42Z): the run-on choice shows under it (`turnBy` 'row', or ` stops`): running on, it fills the gap to the next clip in its place across rows; stopping, it ends at its row's end (`onStops`).
- `edit` and `raw` come from the tracks. Remove's hover text no longer names the retired inset track.
- Use as (AS-31a, Kiva 2026-12-16, lib/swap.ts): the clip's \`UseAs\` menu sits on its first line, before Edit…; \`ways\` and \`onSwap\` come from Timeline.svelte through the tracks.

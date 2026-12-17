# `src/screens/InsetPanel.svelte`

The picked inset clip's panel (AS-22), shown under the tracks in place of a block's panel: its name and length, which
row it starts in, its spot (nine, step 7) and size (S M L Full),
"Back to its own length" after a trim, "Show its row" and Remove. Its cut, speed and crop are its Files line's, set in
its row's Edit window.

- **Used by:** `screens/TimelineTracks.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- SW-1b: its stitches are `ClipStitches.svelte` under the three columns. A stitched start greys the delay; a stitched
  end greys Timing (ClipTiming's `held`), hides "Back to its own length" and the run-on choice: its stitches time it.
- It changes nothing itself: each button calls the tracks' handler, which writes the row's Timeline line.
- Kiva (2026-12-14, before Wednesday's rework): the first line also holds the delay (`from`, a number box, applied on change, rounded to a tenth), the tick box "a clip running on ends" (unticked writes `over run-on`), Edit… (TimelineTracks opens `EditClip` on the clip's Files line: `insetEdit`, `withInsetEdit`), and Remove as an icon, so the panel gets no new line.
- Step 7 (AS-30d, panel arrangement B, Kiva 16:40Z): under the first line, three fixed columns, Where | Size | Timing, as the row panel's. Where: nine spots (`lib/spots.ts`), the word "Custom" (amber, `data-place-free`) and an outline of the real box between them, and H, V. Size: `PlaceSize`. A spot is an anchor kept by place while the panel is open, so S M L Full keep it. Every change goes out as a place (`onPlace`), in the old words where they say it (`placeOf`). No small frame (Kiva 16:08Z): the box is dragged on the big preview.
- Fit its turn (Kiva 18:42Z): the run-on choice shows for it too (`turnBy` 'row', or past its row): running on, it fills the gap to the next clip in its place across rows; stopping, it ends at its row's end.
- AS-27 (unification step 1): a clip whose own length reaches past its row's end (`past`) shows the row clip's choice, the same buttons and words (`RunOn.svelte`), runs or stops (a clip on top can't make its row wait); `onStops` writes ` stops`. Remove's hover text no longer names the retired inset track.
- Step 4: its Timing line is `ClipTiming` (Speed | Length | Fit its turn); `edit` and `raw` come from the tracks.
- Use as (AS-31a, Kiva 2026-12-16, lib/swap.ts): the clip's \`UseAs\` menu sits on its first line, before Edit…; \`ways\` and \`onSwap\` come from Timeline.svelte through the tracks.

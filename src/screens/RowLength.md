# `src/screens/RowLength.svelte`

A row's length set by hand (SB-30, the user's design and picks, 2026-12-14, mock-up
https://claude.ai/artifact/H65SsEKyG4uL679SECwEto): opened by a click on the row's box in the timeline's voice lane
(screens/TimelineTracks.svelte, `paced`), never by a click on its pictures. − and + step to the next half second, the
number double-clicked (or Enter on it) takes a typed length, and the blue edge at the row's end drags it in half
seconds. Written as `lasts 4 s` in the row's Timeline line (lib/timeline.md); "Back to …" in the panel takes it off.

- **Used by:** `screens/TimelineTracks.svelte`. **Tests:** `tests/e2e/rowlength.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Fixed in size and pinned at the row's start, so + stays under the pointer as the row grows (Kiva: "the plus keeps
  running away"); over a row too narrow for it, it sits just above the lane (`above`).
- A drag is shown as it moves through `onPreview` (the Timeline's `pacing`, laid out in place of the row's length)
  and written once, on letting go: one change to undo, not one a pixel.
- Esc closes it through a `keys` layer; a press outside closes it (`outside`), the box that opened it counting as
  inside so its own click toggles, and so does the drag edge (drawn apart from the group): without it, grabbing
  the edge closed the control before the drag could start. Esc in the typed length only ends the typing.
- Amber (`warn`) when the length overrides a take or a read time; the words of the warning are `paceWarning`'s, shown
  in the panel (screens/TimelinePanel.svelte).
- Step 5: snaps with the timeline's one rule (lib/snaps.md): `NEAR_PX`, Alt exact, a dashed blue guide.

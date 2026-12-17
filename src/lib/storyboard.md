# `src/lib/storyboard.ts`

The storyboard's frames (BD-1, Kiva's picks 2026-12-16): `storyFrames` gives one frame for every cut, in time order,
each with its picture(s) or card, where it is (`frameWhere`: "Row 1 · on “running”", "Hold"), its time (`frameTime`),
the words said during it, the row's On screen and a file line. Drawn by `screens/Storyboard.svelte`.

- **Used by:** `screens/ExportStoryboard.svelte`. **Tests:** `tests/unit/storyboard.test.ts`, `tests/e2e/storyboard.spec.ts`.

## Rules and pitfalls

- Read from the video export's `plan` (lib/editxml.ts), never from the script or the layout on its own: the plan is
  held to the timeline's preview every quarter second (onscreen.test.ts), so the storyboard can't disagree with the
  video. A cut is any clip's start on V1 or a clip on top, and any row, hold or placeholder's start (so a clip running
  on into a row gets a frame there, with that row's words). Cuts closer than a frame are one.
- A still held longer is one item in the plan: the hold's own frame comes from the hold's block start.
- A collage where some places switch, not all (Kiva's pick D): `changed` (the others are drawn grey, the switched one
  has a New tag) and `change` in words with the layout's place names (`placeCells`: "Right half").
- Words come from `saidInTime` (lib/exported.ts), heard in the take or estimated, as Subtitles: a word belongs to the
  frame it starts in.
- Clips on top (insets) show on the frame they are on at its start; their own end is not a cut (a frame of the same
  picture without it would add little).

# `src/lib/onscreen.ts`

What the timeline shows at a moment (out of lib/previewhost.svelte.ts, 2026-12-14): `shotOf(stage, block, t)` gives
the picture(s), card and tag, and how far into each video it is (`at`, or `ats` for a collage whose pictures take
turns); `editsOf` gives each picture's edit as shown, a clip fitted to its row (AS-20) handed its turn.

- **Used by:** `lib/previewhost.svelte.ts` (the timeline's preview). **Tests:** `tests/unit/onscreen.test.ts` holds
  the video export's plan (lib/editxml.ts `plan`) to it: every quarter second the same pictures, each video at the
  same moment of its file, with the same edit.

## Rules and pitfalls

- `insetsAt` takes the script's `layers` (AS-29b): the preview's host passes them (lib/previewhost.svelte.ts `layers`), as the export's plan does.
- A clip on top's edit is lib/stitched.ts `topEdit` (SW-1), as the export plan's: a fitted stitch's pace comes from it.
- The export's plan is the timeline's promise: a change here that the plan doesn't follow (or the other way round)
  fails onscreen.test.ts. Kiva saw the MP4 differ from the timeline (2026-12-14): a collage's videos had lost their
  edits, and a clip whose start an earlier row's clip covered started from its first frame.
- A row covered by an earlier row's clip (SB-20) shows its own pictures from where they would be had they played under
  it, not from their start: the preview's `at` counts from the shot's start.
- AS-22: `insetAt` is the inset clip on show at a moment (the latest started, where two overlap) and how far into it; the export's plan cuts its inset track at every start and end so it shows the same, the earlier clip coming back after the later from where it was (`tests/unit/inset.test.ts`).
- AS-25: `insetsAt` (once `insetAt`) gives every inset clip on show, one for each place in use, bottom to top by `placeOrder`; the export's plan has a track for each place in the same order, held together by inset.test.ts.
- KP-66: `insetsSoon` lists the clips on top due within 1.5 s (each at its start) for the preview to make ready ahead;
  `heldOver` keeps a clip on show in its place while the one after it there has no frame yet. `insetKey` is a clip's
  player key, the same in both, so the player made ready is the one that plays.

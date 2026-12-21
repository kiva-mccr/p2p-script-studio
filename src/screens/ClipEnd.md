# `src/screens/ClipEnd.svelte`

A video that ends before its turn in the row does (SB-27, Kiva, 2026-12-10, option A of the mock-up
https://claude.ai/artifact/B1YVi6eHdTA92omBy9AYpH): a dashed line where it ends, a white box like ClipBar's
("ends · 1.5 s early") just before the line, and the rest of its turn hatched, where Play and the video export hold
its last frame (the Resolve / Premiere export leaves a gap there).

- **Used by:** `screens/TimelineTracks.svelte`, one per `clipEnds` entry (lib/timeline.ts). **Tests:**
  `tests/unit/timeline.test.ts` (`clipEnds`), `tests/e2e/timeline.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- What's drawn comes from `clipEnds`, which reads `layout`'s shots and the clip's edited length (`editedClip`, as
  `clipBars`): the marker, Play and the exports agree. A length not known draws nothing.
- A picture only (`role="img"`, `pointer-events: none`): a click goes through to the tile, which picks the row; the
  same in Review, where it comments on the row.
- The box sits left of the line, at most as wide as the part that plays (`max-width`): a very short clip keeps the
  icon and cuts the words, never runs over the tile before it.
- The line is `--flag-mark` (amber), not ClipBar's stitch thread at a cut: it is a heads-up, not a choice.
- AS-21 (Kiva's pick: both places): out of Review the box is a button opening Hold the last frame / Repeat (as
  ClipBar's menu, fixed above it); Repeat writes `repeats` in the file's edit (TimelineTracks' `setRepeat`, through
  `withInsetEdit`, which finds a row's Files line by path). Repeating, no hatching: a thin white line where each round
  starts (at most 200), and the box, at the turn's end (a first round can be too short for it), says "repeats · 4.0 s".
- No script text in it (only the app's words and a length), so nothing for Feedback's Cover.
- Esc in the open menu stops there (`stopPropagation`): in Full it otherwise also reached the layout's Esc and went
  back to the drawer with the menu (found by TL-2c, when changing a clip moved to Full).

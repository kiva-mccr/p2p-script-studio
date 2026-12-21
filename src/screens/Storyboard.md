# `src/screens/Storyboard.svelte`

The storyboard (BD-1, mock-up https://claude.ai/artifact/NUsHEVtRh9bqeNUT1Vd5T5): the frames of `lib/storyboard.ts`
in reading order, `per` to a line (S/M/L = 5/4/3), the details ticked (`show`) under each. Printed landscape like
Print (EX-1); `onScreen` is the export screen's preview.

- **Used by:** `screens/ExportStoryboard.svelte` (the preview), `screens/TimelineBoard.svelte` (the timeline's
  Storyboard layout, BD-2) and `screens/Editor.svelte` (to print). **Tests:** `tests/e2e/storyboard.spec.ts`,
  `tests/e2e/timelineboard.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Cover (Feedback) hides what names the script: a frame's cut word (`frameWord`, its own span in "Row 3 · on “chlorophyll”") and
  its switch line (it names files). Found when the example got a place that takes turns (2026-12-17).
- Kiva's picks (2026-12-16): reading order only, never a snake; no arrows between frames, only the one picture line's
  wrap mark (Lucide's corner-down-right, grey, 16 px) at the start of a line that carries on, and an equal blank
  before the first line so the columns line up. A collage cut where some places switch: the others grey, the switched
  one outlined with a New tag, and the switch in words under the picture. The section's name on its first frame.
- Printing works as Print's (screens/Print.md): mounted only while printing, a direct child of `#app`, class
  `print-view`; Print's global rule hides the rest of the page. `@page` is an adopted stylesheet (SE-1, `lib/pagesheet.ts`).
- Pictures are made one after another (a long script would decode dozens of videos at once); `onReady` once all are
  in, so the print window shows them. A missing picture shows its name instead.
- Kiva 2026-12-17: File names and Length are two ticks (were "File and length"; a kept `file` is ignored), names off
  at first. A video's picture has a play mark top right (a single video with the frame's length), clear of the
  section name (bottom left) and the runs on / Hold badge (bottom right).
- Lines and frames have `break-inside: avoid`, so a frame is never cut across two pages.
- Closed while its pictures are still being made (one at a time): onReady isn't called (KP-65, as Print's KP-69: the
  `gone` check comes after each wait, not only before it). The pictures are shared (lib/madepics.md) and never
  revoked here: opened again, each is there at once (Kiva, 2026-12-21).
- BD-2: `now` outlines the frame under the playhead (the playhead's colour, a Playhead tag); with `onPick` a button
  covers each frame: a click picks it, a double click goes there (`onGo`), and Enter or Space (a click with no count,
  `detail` 0) goes there too, so the keyboard needs no double press.
- A picture's alt and the name shown in place of a missing picture are file names: `data-hide` (Cover found them shown
  once the timeline's board showed the example without its files, 2026-12-18).

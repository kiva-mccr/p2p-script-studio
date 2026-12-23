# `src/lib/seethrough.ts`

DR-3b: `seeThrough(url, name)` says whether a video is see-through (a WebM that carries how solid each point is, as
Sketch's Save clip makes from drawn frames). A see-through clip on top is shown with no black box and no white edge.

- **Used by:** `screens/TimelinePreview.svelte` (the clip on top's box). The video export asks the track it already
  has open (`lib/reel.ts` `playVideo`, `clear`). **Tests:** `tests/e2e/seethrough.spec.ts`.

## Rules and pitfalls

- Only a `.webm` is read (MP4 has no see-through the browser plays); anything unreadable is "no".
- One answer per address, kept: the preview asks on every clip that comes up. The map is emptied at 200 addresses.
- Only clips on top: a row's own video that is see-through still plays on black, as there is nothing under it.
- Not see-through yet: a see-through clip played backwards (lib/backwards.ts draws on a canvas with no see-through).

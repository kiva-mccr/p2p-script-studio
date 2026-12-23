# `src/screens/TimelineFiles.svelte`

A row's files only for the timeline (lines ending ` (timeline)`, SB-1) in Write's Images & files: 30 × 22 thumbnails
in one line after a faint "Timeline" (TL-4, Kiva's pick B 2026-12-21; it replaced the "+2 for the timeline" chip).

- **Used by:** `screens/FilesCell.svelte`. **Tests:** `tests/e2e/timeline.spec.ts`, `cliptiming.spec.ts`, `shared.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- As many as the line's measured width holds (`room`, 0 until measured, so the first frame shows only "+N"), then
  "+3", which opens the first one left out. The line is always 22 px tall, so the row never grows.
- A click calls `onOpen`: FilesCell → WriteRow → Write → Timeline's `showFile`, which opens Full on the row, or on its
  clip on top when it is one, never both (TimelineTracks lets a clip go when a row is picked).
- Each thumbnail still carries to another row (`carry`) and has the file's right-click menu (`menu`), but no ⋯
  (`data-dots="off"`): beside a 30 px thumbnail it covered the next one.
- No picture yet: a grey stand-in; none at all (a splat, a missing file): its kind's icon (`iconOf`, FileTile.svelte).

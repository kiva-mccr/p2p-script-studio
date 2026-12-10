# `src/lib/videomake.svelte.ts`

Making the video (SB-3), shared by Export › Video and Export › Published video (YT-1): `VideoMake` works out the
plan from the script laid out in time, the text on the picture, whether the settings make sense (`ready`, `can`), and
`save()` makes the file and downloads it. Before YT-1 this was inside `ExportVideo.svelte`.

- **Used by:** `screens/ExportVideo.svelte`, `ExportPublished.svelte`. **Tests:** `tests/e2e/video.spec.ts`.

## Rules and pitfalls

- Made in a component's setup: `kept` starts an `$effect`.
- The video being made, the one made and what went wrong are the export session's (`session.video`), so making
  carries on across formats and both screens show the same progress.
- Rows with no take "Left out" lay the script out again here; otherwise the layout is the session's own.
- A failure sets `session.video.failed`, which the screen must show (FX-4): `problem()` alone shows nothing.

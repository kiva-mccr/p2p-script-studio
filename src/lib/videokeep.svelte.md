# `src/lib/videokeep.svelte.ts`

The timeline's videos kept in memory while a script is open (PF-22, plan agreed by Kiva, 2026-12-08). `keepVideos`
gives every video of the script a URL at once (the file on the drive). `want(paths)` (CR-5) names the videos the
timeline is about to need, the nearest first: only those are copied into memory, one at a time, and each swaps its
URL for the copy's. Before CR-5 every video was copied on opening (25 videos: 500 MB before the timeline was looked at). `kept` holds the URLs,
how far the copy being made has got, and which are in memory. The cap is `videoMemory.mb`, set in Settings
(`setVideoMemory`, localStorage `video-memory-mb`, 1500 to start, 0 for none).

- **Used by:** `screens/Editor.svelte` (`keepVideos` when the list of videos changes, `forgetVideos` on leaving),
  `screens/Timeline.svelte` (the preview's URLs and the status), `screens/TimelineTracks.svelte` (the bars), `lib/previewhost.svelte.ts` (`want`), `screens/Settings.svelte` (the cap). Uses `lib/patience.ts` for `kept.slow`.
  **Tests:** `tests/e2e/videokeep.spec.ts`, `tests/unit/patience.test.ts`.

## Rules and pitfalls

- No URL is revoked until the script is left: a URL replaced (by the copy, or a changed file) goes to `stale`, as a
  `<video>` may still be playing it. The preview's layers keep the URLs they were made with (PreviewShot.md).
- A file is copied again only when its size or date changes, checked when the Editor asks (the list of videos changed).
- Past the cap a video keeps its drive URL; a new cap applies at once (copies over a lower one go back to the drive,
  the last made first).
- `round` stops a copy still running for a script that was left.
- `want` replaces the queue each time: a video no longer near the playhead is not copied (the copy under way
  finishes). A copy made stays until the script is left; nothing is dropped to make room, since a dropped copy's URL
  can't be revoked while a `<video>` may hold it, so its memory would not come back.
- The Timeline wants the video on show and the next ones in the script (3 in all), and nothing while it is folded
  with no preview on show. `kept.total` counts those copied and those about to be, for "Loading videos … n of m".
- The bar's "Loading videos…" shows from `kept.slow`, never from `kept.loading` (KP-44, Kiva's pick A, 2026-12-14): a
  copy from this computer takes about 13 ms, and showing it straight flashed the status in beside View at every cut,
  so View, zoom and Fold jumped left and back. `slow` comes on after 0.5 s of copying and stays at least 1 s
  (lib/patience.ts); its "n of m" is held to m while it stays. The clip's own bar (TimelineTracks) still follows `loading`.

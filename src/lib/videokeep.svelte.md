# `src/lib/videokeep.svelte.ts`

The timeline's videos kept in memory while a script is open (PF-22, plan agreed by Kiva, 2026-12-08). `keepVideos`
gives every video of the script a URL at once (the file on the drive), then copies each into memory, one at a time,
in the script's order (`hurry` puts the one on show first), and swaps its URL for the copy's. `kept` holds the URLs,
how far the copy being made has got, and which are in memory. The cap is `videoMemory.mb`, set in Settings
(`setVideoMemory`, localStorage `video-memory-mb`, 1500 to start, 0 for none).

- **Used by:** `screens/Editor.svelte` (`keepVideos` when the list of videos changes, `forgetVideos` on leaving),
  `screens/Timeline.svelte` (the preview's URLs, the bars and the status), `screens/Settings.svelte` (the cap).
  **Tests:** `tests/e2e/videokeep.spec.ts`.

## Rules and pitfalls

- No URL is revoked until the script is left: a URL replaced (by the copy, or a changed file) goes to `stale`, as a
  `<video>` may still be playing it. The preview's layers keep the URLs they were made with (PreviewShot.md).
- A file is copied again only when its size or date changes, checked when the Editor asks (the list of videos changed).
- Past the cap a video keeps its drive URL; a new cap applies at once (copies over a lower one go back to the drive,
  the last made first).
- `round` stops a copy still running for a script that was left.

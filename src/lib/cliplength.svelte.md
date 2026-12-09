# `src/lib/cliplength.svelte.ts`

How long each video in the script runs (SB-20), so a clip longer than its row's voice-over can run on under the next
row or make the row wait. `readClipLengths` reads the script's videos one at a time (only their headers, through a
muted `<video>`); `clipSeconds` gives a length once read. `videoSeconds` reads one file.

- **Used by:** `screens/Editor.svelte` (reads), `lib/play.svelte.ts`, `screens/Timeline.svelte`, `lib/exportsession.svelte.ts`, `screens/ExportVideo.svelte`,
  `screens/Subtitles.svelte` (pass `clipSeconds` to `layout`). **Tests:** `tests/e2e/timeline.spec.ts` (SB-20).

## Rules and pitfalls

- Kept for the folder open; another folder starts afresh. A file is read again only when its lastModified changes, and
  the Editor asks only when the script's list of videos changes (not on every key), to spare the network drive.
- A webm recorded in the browser says its length is Infinity until asked for a time past its end: `videoSeconds` asks
  `mediaLength` (lib/media.md), which seeks far ahead and takes the length from `durationchange`.
- A video the browser can't decode (test Chromium has no H.264, so the example's .mp4) has no length: it stops at its
  row's end, as before SB-20. Each read gives up after 10 s.

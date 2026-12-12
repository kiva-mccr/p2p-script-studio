# `src/screens/ExportSubtitles.svelte`

Export > Subtitles (CC-1, EX-5): the settings (timed from the finished video or from the script's timeline, lines and
letters a line, reading speed, .srt or .vtt; kept as `export-subtitles`) and Save. The middle is `Subtitles.svelte`,
which makes the file and gives it back (`out`).

- **Used by:** `screens/Export.svelte`. **Tests:** `tests/e2e/subtitles.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- From the timeline, the rows' times are the session's layout (`session.laid` and `session.length`), handed to
  `Subtitles.svelte` as `inTime`: the same timings as Resolve / Premiere and the video use.
- Save stays greyed until there is at least one subtitle.
- "Spell words as the script does" only shows when timed from the video.

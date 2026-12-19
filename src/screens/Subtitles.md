# `src/screens/Subtitles.svelte`

Export's middle for Subtitles (CC-1, EX-5, the mock-up https://claude.ai/artifact/VDfaUyxbwcoMPwTmT8fD21): the drop
area, the video with the subtitle drawn over it as it plays, the hearing's progress, then the strip, the counts and
the list of subtitles to check. Its settings (`How`, kept as `export-subtitles`) are in `ExportSubtitles.svelte`; the rows' times for "the script's timeline" come in as `inTime` (the export session's layout, lib/exported.md `saidInTime`);
it gives Export the file to save through `out`.

- **Used by:** `screens/ExportSubtitles.svelte`. **Tests:** `tests/e2e/subtitles.spec.ts`, `cover.spec.ts`, `untrusted.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Full screen (PX-3) takes `.watch`: the video, the subtitle drawn over it (bigger, fixed near the bottom) and its bar.
- The video plays with the site's plain player bar under the stage (PX-2, `PlayerBar`); a cue's click still seeks
  and plays the same element, and the bar follows it.
- The video never leaves the computer: `hearVideo` (lib/hear.ts) decodes its sound and hears it in pieces in the
  speech worker. The page is left mid-hearing: it stops after the piece it is on.
- Kept in this browser (the user's choice B), in IndexedDB `p2p-script-studio-subtitles`, by script folder, file name
  and size: what was heard, the chips swapped and the subtitles nudged or typed over. Choosing the same video again
  isn't heard again. Listed in For IT (lib/forit.ts).
- Script and video words go in `data-hide` (Feedback's Cover); the chips' own words don't.
- Script text reaches the page only as Svelte text, never `{@html}` (SE-3).
- From the timeline (EX-5) nothing is heard: no chips, no nudges, no typing over (the script is the place to change).

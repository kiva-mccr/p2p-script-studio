# `src/screens/ExportStoryboard.svelte`

Export > Storyboard (BD-1): the storyboard as it prints, in the middle; on the right a tick for each detail under a
frame (Time and row, File and length, Words, On screen) and the frame size (S/M/L). Print… hands the frames to the
Editor, which prints them as Print does.

- **Used by:** `screens/Export.svelte`. **Tests:** `tests/e2e/storyboard.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The choices are kept as `export-storyboard` through lib/storyhow.svelte.ts, one set with the timeline's Storyboard layout (BD-2); Kiva's defaults: the first three ticked,
  On screen not, M.
- The only way in is Export / Share (Kiva's pick); a button on the timeline is a later idea (BD-2).
- Frames come from the session's layout (`session.laid`, `session.length`), so the takes are read first.

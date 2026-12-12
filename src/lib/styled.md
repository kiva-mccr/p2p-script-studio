# `src/lib/styled.ts`

A save that only changed how the video looks (HI-5, agreed by the user 2026-12-10, mock-up
https://claude.ai/artifact/P1ktspLKEX5DiZWevuj97S): a video's edit on its Files line (cut, speed, mute, reverse, crop),
a row's storyboard timeline (its `Timeline:` line, or a file added only for the timeline), or the script's video
settings (`shape`, `preview text`). `styled` says what such a save did, or null for any other save. History's
timeline draws it as a tick (lib/tree.md) and the Versions list titles it by what it did (`summary`, lib/history.md).

- **Used by:** `lib/history.ts` (`summary`, `touched`). **Tests:** `tests/unit/styled.test.ts`,
  `tests/e2e/history.spec.ts` (the HI-5 test).

## Rules and pitfalls

- Style only: a save that also changed words, a file, a credit, the status, a section, or added, moved or removed a
  row is not style. Neither is a save that changed nothing (`authors` alone changes with who saves).
- It takes scripts, not texts, and `above`: `summary` and `touched` hand it the stretch `rowSpan` gave them (AR-2), so
  a long History is not read whole for it. A settings change is in the front matter, where `rowSpan` gives up, so
  those are read whole, as before.
- Files lines are read through `shown(row)` (lib/shown.md: the edit, the timeline mark) and the edit is taken off
  with `setFileOption`: a new option on a Files line that is style is added here, never with a regex.
- A new setting kept in the front matter that only changes how the video looks goes in `LOOKS`, with its words in
  `styled` and its name in `changes` (lib/history.ts), or a save of it shows as "No changes to the rows".
- Plain TypeScript, no runes.
- A picture's turn and crop (AS-6) are titled "Turned / Cropped the picture in row n": a changed file that isn't a
  video makes the title say picture (only when no video changed with it). A turn turns the crop's numbers too, so the
  crop counts as changed only when `sourceCrop` covers another part of the file (`samePart`).

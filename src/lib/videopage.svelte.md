# `src/lib/videopage.svelte.ts`

Export › Published video while it is open (YT-1): `VideoPage` holds video.md's fields as typed (`video`) and where
the saving stands (`state`: reading, saved, saving, failed, unread). `changed()` saves a moment after the last key,
`save()` at once, `leave()` what is still waiting when the export screen closes.

- **Used by:** `screens/Export.svelte` (makes it, for the top bar's date), `ExportPublished.svelte`.
  **Tests:** `tests/e2e/published.spec.ts`.

## Rules and pitfalls

- The fields are saved as typed, whether or not Publish was pressed (Kiva's words).
- One write at a time (`#writing`), and a key typed during a write stays in the page: only fields still as they were
  sent take the file's value back.
- `unread`: video.md is there and couldn't be read. Nothing can be typed until Try again reads it, so it is never
  written over blind.
- `video-save-after` (lib/knobs.ts) shortens the wait in tests.

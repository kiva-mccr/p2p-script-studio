# `src/screens/ExportEdit.svelte`

Export > Resolve / Premiere (EX-19): the session's layout of the script in time (`session.laid`) planned as tracks,
markers and captions (`plan`, lib/editxml.md), drawn by `EditPreview.svelte`, and saved as a .zip with its media
(`editZip`, lib/editmedia.md). Settings are kept as `export-edit`.

- **Used by:** `screens/Export.svelte`. **Tests:** `tests/e2e/editexport.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Subtitles start ticked (EX-35, 2026-12-19). Settings are kept whole, so a browser that saved them before kept
  `captions: false`: `export-edit-srt` ticks it once, then the person's choice is kept again.
- The plan is redrawn as the settings change; the media are only made on Save .zip.
- Save stays greyed while a Custom box isn't a size or rate (`editFrame`, `editFps`; `FrameChoices.svelte`, #217), and
  while a zip is being made.
- The zip being made and the files left out of the last one are the session's (`session.edit`), so they are still
  shown after a look at another format. Files that couldn't be read are named under the preview after saving.
- A failure is shown in the page (role alert, with Copy details), never only noted for Copy details: FX-4, where
  `problem()` alone left Save doing nothing visible. `session.*.failed` holds it until the next Save.

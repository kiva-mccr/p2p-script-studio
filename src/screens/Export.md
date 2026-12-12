# `src/screens/Export.svelte`

The export screen (EX-9, board 27): opened from an item under Export in Export / Share, in place of the script.
Formats on the left (Print / PDF, Fountain, Final Draft, Voice-over, Resolve / Premiere, Video, Subtitles, Published video); the format
showing draws the real result in the middle and its settings and Print… or Save on the right. Back to the script, the
title in the breadcrumb, or Esc returns.

Since AR-3 this file is only the header, the list of formats and which one shows. Each format is its own file
(`ExportPrint`, `ExportScreenplay` for Fountain and Final Draft, `ExportVoice`, `ExportEdit`, `ExportVideo`,
`ExportSubtitles`, `ExportPublished`), drawn inside `ExportFrame.svelte`; what outlives a change of format is `lib/exportsession.svelte.ts`;
every format reads the script through `lib/exported.ts`.

- **Used by:** `screens/Editor.svelte` (`openExport`, which saves what is waiting and works out the version first).
  **Tests:** `tests/e2e/export.spec.ts`, `print.spec.ts`, `editor.spec.ts`, `voice.spec.ts`, `editexport.spec.ts`,
  `video.spec.ts`, `subtitles.spec.ts`, `published.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A new format: an entry in `FORMATS` and `Format`, a branch here, its own `Export<Name>.svelte` in an `ExportFrame`,
  and its item in the Export menu (`Header.md`). Its settings are `kept(…)` (lib/exportkept.svelte.md).
- A format's file is only mounted while it shows, so it does no work otherwise. Anything slow to make again or still
  being made (decoded takes, the layout in time, a video on its way) goes in the session, not in the format's file.
- Fountain and Final Draft share one file with different settings: `{#key format}` makes it again for the other.
- The preview is drawn from the same code as the file (each format's note says how).
- Esc goes back, but not from a text field (the speaker name, the published video's fields).
- YT-1: the published video's page (`VideoPage`, lib/videopage.svelte.md) is made here, so the top bar reads
  "Published · Dec 10" on any format, and "Not published yet" on Published video; what is still unsaved goes as the
  screen closes.
- Messages (no takes, takes that can't be read) are shown in the preview, not as the Editor's toasts.
- `PrintChoices` and `Format` are exported from here for the Editor.
- `elsewhere` (YT-1c): the name of another branch the video was published from; the pill names it.

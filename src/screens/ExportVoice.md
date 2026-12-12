# `src/screens/ExportVoice.svelte`

Export > Voice-over (EX-11, #237): every row's take in row order, joined in one .mp3 (the default, about a tenth the
size) or .wav. This file is the preview, the settings and Save; the takes and the file being made belong to the
session (`session.voice`, lib/voicejoin.svelte.md, with its settings `session.voiceHow`).

- **Used by:** `screens/Export.svelte`. **Tests:** `tests/e2e/voice.spec.ts`, `export.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The takes are decoded once, the first time the format shows; the settings only line them up again, and a look at
  another format makes nothing again, and one worker makes every file of the visit (`voice.spec.ts` counts them).
- Save stays greyed until the file it saves is ready ("Making the .mp3…"); the preview plays the .wav meanwhile. The
  caption gives the file's size once made.
- Silence for a row lasts its read time at the speaking speed (Settings). A row in the list plays the file from where
  that row starts (`VoicePreview.svelte`).
- No takes, or takes that can't be read, are said in the preview (`VOICE_FAILED`), never as a raw error.

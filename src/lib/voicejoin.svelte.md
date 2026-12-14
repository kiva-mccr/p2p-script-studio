# `src/lib/voicejoin.svelte.ts`

Export > Voice-over while the export screen is open (EX-11, #237): `VoiceJoin` decodes the takes once (the first time
the format is picked) and moves their sound to the voice-over's worker (lib/voicefile.md), lines them up with the
settings (a gap between rows, silence for rows with no take), and has the worker make the joined .wav and the .mp3
again whenever the settings change. Split out of
`Export.svelte` (CU-1); the decoding and joining themselves are `lib/voiceexport.ts`.

- **Used by:** `lib/exportsession.svelte.ts`. **Tests:** `tests/e2e/export.spec.ts`, `tests/e2e/voice.spec.ts`.

## Rules and pitfalls

- The joined voice-over is the takes back to back (its own gap, silence for a row with no take at its read time),
  not the timeline's timing: it never had holds, placeholders or a clip's wait, and it ignores a length set by hand
  and the silent-row default too (SB-30). Resolve / Premiere and the video carry the timeline's timing.

- Made in a component's setup (by `ExportSession`): its constructor starts `$effect`s.
- A file being made when the settings change is dropped (`stale`), so Save never gets an old one; Save waits for
  `saved`, the .mp3 or the .wav as picked.
- A failure is `failed` with `VOICE_FAILED` shown in the page (and logged by `problem`), never a raw error.
- The settings and the script are read through their own `$derived` (`#script`, `#gapOn`, `#silence`, `#mp3On`), never
  with `this.get()` inside an effect or a list: `get` also reads which format is showing, so the .wav and the .mp3 were
  made again at every change of format once Voice-over had been opened (AR-3, found by measuring: 0.6 s of freeze each
  time with 300 takes). `voice.spec.ts` counts the workers.
- The page keeps no take's sound: each take's waveform (60 bars) is worked out as it is decoded, then its sound is moved
  to the worker. `clips` and `lined` are rows' numbers, lengths and bars.

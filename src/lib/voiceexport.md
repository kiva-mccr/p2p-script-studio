# `src/lib/voiceexport.ts`

The voice-over as one file (EX-11, asked by the user for their work): `readClips` (each row's take, in row order,
decoded to mono) and `lineUp` (with silence for rows with no take, EX-9). The .wav (lib/wav.ts) and the .mp3 are made
in the voice-over's worker (lib/voicefile.md).

- **Used by:** `lib/voicejoin.svelte.ts` (Export's voice-over), `lib/editmedia.ts` (`decoder`, `cleaned`, `readTake`). **Tests:** `tests/unit/voiceexport.test.ts`,
  `tests/e2e/voice.spec.ts`.

## Rules and pitfalls

- Decoding uses an `OfflineAudioContext` at the output rate: it needs no click and resamples every take to 48 kHz.
- A row with no take, or a take that can't be read, is left out (or silent, with `lineUp`'s `silence`); the export
  screen says how many.
- No gap between takes by default: the user asked for the takes joined. The export screen offers half a second.
- Each take is `cleaned` (cropped and made louder as set in Settings, AU-4) from its JSON, like Play plays it.
- `readClips` decodes four takes at a time (300 took 9 s one by one) and hands each to `keep` as it is decoded, in
  any order; what it gives back is in row order.
- Never tried on Chrome's real webm takes here: tests record a WAV.

# `src/lib/wav.ts`

The voice-over as a WAV (EX-11): `wav` (one take, for Resolve / Premiere's zip) and `wavFile` (the takes joined, with
an optional gap, made in the voice-over's worker, lib/voicefile.md). Split out of `lib/voiceexport.ts` so the worker
imports nothing else. It also holds `KBPS`, the .mp3's bit rate, so the page can show it without pulling in
the encoder (lib/mp3.md).

- **Used by:** `lib/voicefile.worker.ts` (`wavFile`), `lib/editmedia.ts` (`wav`), `lib/mp3.ts` and `screens/ExportVoice.svelte` (`KBPS`). **Tests:** `tests/unit/voiceexport.test.ts`,
  `tests/e2e/voice.spec.ts`.

## Rules and pitfalls

- WAV, not webm: video editors don't take the browser's recordings. Mono, 16-bit, clipped to full scale.
- Imports nothing: the worker that uses it must not pull in a `.svelte.ts` file (`$state` is not defined in a worker,
  found when the voice-over's worker first ran).
- `wavFile` never joins the takes into one big array first (PF-6: it held an extra 150 MB for 150 takes). It used to
  run on the page a slice at a time with pauses (150 takes in one go froze it for 0.7 s); in the worker it runs in one
  go, so the .mp3's steps can't hold it up.

# `src/lib/mp3.ts`

The voice-over as an .mp3 (#237, EX-29, board 86): `encodeMp3` encodes the lined-up takes, with the gap between them,
as mono MPEG-1 layer III at 128 kbps (`KBPS`) and the takes' 48 kHz, with LAME (`@breezystack/lamejs`, an ES-module
copy of lamejs, LGPL-3.0). `mp3Steps` is the same in small steps, for the voice-over's worker (lib/voicefile.md).

- **Used by:** `lib/voicefile.worker.ts`, `screens/ExportVoice.svelte` (`KBPS`). **Tests:** `tests/unit/mp3.test.ts`,
  `tests/e2e/voice.spec.ts` (the saved file decodes as sound of the right length).

## Rules and pitfalls

- In a worker: lamejs does about 25 × real time (54 s for 23 minutes of takes), which would freeze the page.
- `mp3Steps` gives way after each 32 frames so the worker can hear a newer setting; it makes the same bytes as
  `encodeMp3` (a unit test).
- The preview plays the WAV (ready at once, timed to the sample); the .mp3 is the same takes, made in the background,
  and Save waits for it. LAME adds about 50 ms of silence at the start, too little to matter for the lit rows.
- Nothing is sent anywhere: the encoder ships with the app.

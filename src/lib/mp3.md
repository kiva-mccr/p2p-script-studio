# `src/lib/mp3.ts`

The voice-over as an .mp3 (#237, EX-29, board 86): `encodeMp3` encodes the lined-up takes, with the gap between them,
as mono MPEG-1 layer III at 128 kbps (`KBPS`) and the takes' 48 kHz, with LAME 3.100 built as WebAssembly
(`wasm-media-encoders`, MIT; LAME itself is LGPL), in the voice-over's worker (lib/voicefile.md). It replaced lamejs
(AR-3b): 4.5 × as fast, the same size and quality (25.4 dB signal to error against the .wav for both, the same 1,105
samples of delay at the start), but not the same bytes.

- **Used by:** `lib/voicefile.worker.ts`, `screens/ExportVoice.svelte` (`KBPS`). **Tests:** `tests/unit/mp3.test.ts`,
  `tests/e2e/voice.spec.ts` (the saved file decodes as sound of the right length).

## Rules and pitfalls

- In a worker: about 90 × real time (15 to 18 s for 23 minutes of takes; lamejs took 55), which would still freeze
  the page.
- `between` is awaited after each 32 frames, so the worker can pause and hear a newer setting; false stops it.
- The library inlines its WebAssembly as a data: URL and fetches it: the page's policy allows `connect-src data:` and
  `'wasm-unsafe-eval'` (lib/csp.md). Import only `createMp3Encoder`, so its Ogg encoder (440 KB) stays out: the worker
  is 185 KB.
- The encoder hands back a view of its own memory: copy it (`slice`) before encoding more.
- The preview plays the WAV (ready at once, timed to the sample); the .mp3 is the same takes, made in the background,
  and Save waits for it. LAME adds about 50 ms of silence at the start, too little to matter for the lit rows.
- Nothing is sent anywhere: the encoder ships with the app.

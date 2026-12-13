# `src/lib/mp3.ts`

The voice-over as an .mp3 (#237, EX-29, board 86): `encodeMp3` encodes the lined-up takes, with the gap between them,
as mono MPEG-1 layer III at 128 kbps (`KBPS`, kept in lib/wav.ts) and the takes' 48 kHz, with LAME 3.100 built as
WebAssembly, through Mediabunny's own MP3 encoder (`@mediabunny/mp3-encoder`, MPL-2.0, the maker of mediabunny; LAME
itself is LGPL), in the voice-over's worker (lib/voicefile.md). It replaced wasm-media-encoders (SM-1, 2026-12-13: no
release since May 2024), which had replaced lamejs (AR-3b). Same speed (2 minutes of tone in 0.7 s in Node, both)
and the same size.

- **Used by:** `lib/voicefile.worker.ts`. **Tests:** `tests/unit/mp3.test.ts`, `tests/e2e/voice.spec.ts` (the saved
  file decodes as sound of the right length).

## Rules and pitfalls

- In a worker: about 90 × real time (15 to 18 s for 23 minutes of takes), which would still freeze the page.
- Only the worker may import this file: it pulls in Mediabunny (the worker is 590 KB with it, made only when the
  voice-over is exported). The page reads `KBPS` from lib/wav.ts for that reason.
- Mediabunny's workers are built in the iife format, so a dynamic `import()` here would inline all of Mediabunny
  (1.3 MB): keep the imports static and named.
- `between` is awaited after each 32 frames' worth of samples, so the worker can pause and hear a newer setting;
  false cancels the output and gives null.
- The encoder runs LAME in a worker of its own made from a `blob:` address (allowed by `worker-src` in lib/csp.ts and
  the sealed app's policy) and needs `'wasm-unsafe-eval'`.
- `xingHeader: false`: the file starts with a plain audio frame, as before (the unit test checks the first bytes).
- The preview plays the WAV (ready at once, timed to the sample); the .mp3 is the same takes, made in the background,
  and Save waits for it. LAME adds about 50 ms of silence at the start, too little to matter for the lit rows.
- Nothing is sent anywhere: the encoder ships with the app.

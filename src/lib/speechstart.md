# `src/lib/speechstart.ts`

How both speech workers start their model (AR-5a): `startSpeech(make, check, fallback?)` makes it on the graphics card
(WebGPU) when the browser offers one, runs `check` on a second of silence (16,000 samples), and makes it on the
processor (WebAssembly) when there's no card or the card fails. Used by `speech.worker.ts` (Follow my voice) and
`hear.worker.ts` (cuts on a word); each keeps only its model, its settings per device and its messages.

- **Tests:** `tests/unit/speechstart.test.ts` (no card, a card that throws, a card that fails the check, one that
  passes), with a fake model. The real models never run in Claude's container.

## Rules and pitfalls

- The check is what catches a card that has an adapter but can't run the model: it fails there, not mid-script.
  Keep it the same call the worker makes for real (Whisper's check passes its options).
- `fallback` runs only after a failed card, before the processor's try: Follow my voice clears its download tally
  there so the processor's files are counted afresh.
- No imports: a worker never imports a `.svelte.ts` file, and this stays free of Transformers.js so it is tested alone.

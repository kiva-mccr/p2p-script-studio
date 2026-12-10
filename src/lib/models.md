# `src/lib/models.ts`

The speech models' loader (SE-1, SE-5), imported by `speech.worker.ts` (Follow my voice) and `hear.worker.ts` (cuts on
a word) instead of Transformers.js's own `pipeline`: `speechPipeline<T>(model, options)` makes a speech-recognition
pipeline, typed loosely (Transformers.js's own types are too large for the checker). Which device it runs on is
lib/speechstart.md. Everything comes from the app: the runtime's WebAssembly and the
models, pinned in `models.lock.json` and served from the files site (BX-9, lib/filesite.md; built by `scripts/models.ts`).

- **Used by:** both speech workers. **Tests:** none run the real model here (no Hugging Face); the stand-ins are in
  `tests/e2e/heard.spec.ts` and `teleprompter.spec.ts`.

## Rules and pitfalls

- Never Hugging Face (`allowRemoteModels = false`; the policy no longer allows it either). The website reads
  `models/<revision>/<model>/…` on the files site: a new pin is a new address, so a browser's kept copy is never mixed in.
- `npm run build` doesn't fetch the models (only the deploy can reach Hugging Face): in tests and `npm run preview`
  the model files are missing, and the stand-ins replace the workers anyway.
- In the sealed app (SE-10) there's nothing beside the page: `pipeline` waits for the page to hand over the runtime
  (as `wasmBinary`) and the models' zip added in Settings (`lib/sealedmodels.ts`), and Transformers.js reads each file
  through `customCache` as a slice of the zip. With no zip added, `pipeline` throws "The speech models aren't added" before reaching for a file (which the
  policy would refuse).
- Transformers.js sets ONNX Runtime's `wasmPaths` to cdn.jsdelivr.net when it loads. Setting `wasmPaths` to `{}` makes
  the runtime use the glue built into the worker and the `.wasm` Vite emitted beside it, from this site. Keep it set
  before the first `pipeline()` call: the runtime reads it once, when it starts.
- Whisper's q4 decoder (124 MB) is over GitHub Pages' 100 MB a file: Whisper uses q8 on WebGPU too (`hear.worker.ts`).
  A model file over 100 MB can't be served from the site: check sizes when pinning.

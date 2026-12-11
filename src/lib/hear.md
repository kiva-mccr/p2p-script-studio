# `src/lib/hear.ts` and `src/lib/hear.worker.ts`

Hearing a take's words for cuts on a word (SB-8) and the word lit as it's spoken (AU-14): `hear` decodes a take to 16 kHz and asks a worker running Whisper
(`onnx-community/whisper-base_timestamped`, through transformers.js, `return_timestamps: 'word'`) when each word
starts. On the graphics card (WebGPU) where there is one, otherwise on WebAssembly (`startSpeech`, lib/speechstart.md).

- **Used by:** `lib/voice.svelte.ts` (`VoiceOver.hearAll`), `screens/Subtitles.svelte` (`hearVideo`, CC-1). **Tests:** `tests/e2e/heard.spec.ts` (with a stand-in),
  `tests/unit/timeline.test.ts` (`heardWords`).

## Rules and pitfalls

- Each word comes with its start and (AU-14) its end, rounded to 1/100 s. Run on the example's takes (the made-up
  Kokoro voice) in Node with the deploy's pinned files, 2026-12-02: every word heard, ends within a few hundredths of
  the next start except at commas and full stops (the pauses). Those timings are the example's `words`.
- Whisper's decoder is q8 on WebGPU and WebAssembly (SE-5): its q4 is 124 MB, over GitHub Pages' 100 MB a file, so
  the app can't serve it (`lib/models.md`).

- Whisper, not Moonshine (Follow my voice): only Whisper gives word timings. The `_timestamped` export carries the
  cross attentions word timings need; a plain Whisper export fails with `return_timestamps: 'word'`.
- About 150 MB, downloaded once from Hugging Face and kept by the browser; no sound leaves the computer. Only takes of
  rows cut on a word are heard, so someone who never cuts never downloads it.
- The sensors (PB-16): "speech: take" is a take from the call to its words, waits included (the decode, and another
  take or a piece of a video ahead in line); "speech: word times" is only the worker hearing it, with `seconds` of
  sound. Before, one sensor took both, and a long line read as hearing running for minutes.
  The length is read before the sound goes to the worker (CR-12): its buffer moves there, and read after, it was 0 s.
  Tested in tests/unit/hear.test.ts.
- The model, its settings and how its answer becomes words are in `lib/whisper.ts`, shared with the big example's
  build (scripts/bigexample/words.ts): change them there.
- One take at a time (`busy`); the worker is kept for the page. Takes over 30 s are heard in 30 s pieces.
- Tests can't download the model (no Hugging Face here): `window.studioHear`, when a test sets it, stands in for it.
  The real model and its timings on a real voice were never seen here.
- `hearVideo` (CC-1) hears a whole video: its sound decoded at 16 kHz, cut by `pieces` about every 30 s at the
  quietest tenth of a second in the 5 s before (so no word is cut in two), each piece asked in turn through `busy`
  (takes being heard share the one worker, which answers one at a time), times moved by where the piece starts.
  The stand-in `window.studioHear` gets the whole video. A real video through real Whisper was never heard here.

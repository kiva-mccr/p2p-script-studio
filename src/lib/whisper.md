# `src/lib/whisper.ts`

Whisper with word timings (SB-8): the model's name, its dtype and options, and `wordsOf`, which turns its answer into a
take's `words` (each word with its start and end, to 1/100 s). One definition for the app's worker (`hear.worker.ts`)
and the big example's build (`scripts/bigexample/words.ts`, PB-16), so a take heard at build time reads as one heard
in the browser.

- **Used by:** `lib/hear.worker.ts`, `scripts/bigexample/words.ts`. **Tests:** `tests/e2e/heard.spec.ts` (with a
  stand-in); the real model only in the big example's build.

## Rules and pitfalls

- No Node or browser imports: the build script imports it with its `.ts` extension.
- The model must stay pinned in `models.lock.json` and wanted in `scripts/models.ts`: the files site serves only those.
- transformers.js 4.3.2 (and 4.4.0-next.1) gives each word the next word's times: on the example's takes every start
  came one word late against 3.8.1 and the sound itself, in the browser and in Node (RL-4, checked 2026-12-11). Before
  any upgrade, hear one take with both versions and compare the starts.

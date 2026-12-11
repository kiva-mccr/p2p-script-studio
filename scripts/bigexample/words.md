# `scripts/bigexample/words.ts` (PB-16)

Hears every take of the big example at build time, with the app's own Whisper and settings (`src/lib/whisper.ts`),
and writes its `words` into the take's JSON, so the big example opens with nothing to hear. Before, all 19 takes were
heard on first opening, one after another, while Kiva played it (24 of 27 freezes in that reading came while it ran).
Run by `build.sh` after `takes.py`.

## Rules and pitfalls

- The model comes from the files site (src/lib/filesite.md), each file checked against `src/lib/models.lock.json`
  and kept in `<work>/whisper/`: Hugging Face isn't reachable from a Claude session, the files site is.
- A take decodes through ffmpeg at 16 kHz, one channel, as the app decodes one for hearing (lib/hear.ts).
- A take with nothing heard stops the build: the app would hear it again on opening.
- Run here on the release's 19 takes in Node (CPU), 2026-12-11: every take heard, 7 to 22 words each, about 30 s.

# `src/lib/voicefile.ts` and `src/lib/voicefile.worker.ts`

Export > Voice-over's worker (the Voice-over speed-up, 2026-12-09, perf/voice-over in the project files): one worker for
the export screen's visit holds every take's sound and makes the joined .wav (`wavFile`) and the .mp3 (`encodeMp3`)
from it. `VoiceFile` is the page's side: `take` moves a take's sound to it as it is decoded, `make` asks for a file
from the rows lined up (each row's number and length only), `stop` ends it.

- **Used by:** `lib/voicejoin.svelte.ts`. **Tests:** `tests/e2e/voice.spec.ts` (one worker for the visit, the saved
  files), `tests/unit/mp3.test.ts` (stopping between steps).

## Rules and pitfalls

- The takes are moved (transferred), never copied: before, every tick of a box copied all the sound (about 250 MB for
  300 takes) to a new worker on the page's thread, 0.4 to 0.7 s of freeze (2 to 4 s on a slow processor). After `take`
  the page's copy is empty, so the waveform's bars are worked out before (`lib/voicejoin.svelte.ts`).
- One file of each kind at a time: a newer `make` gives the older one null at once. The worker stops an older .mp3
  between its steps (a pause every 100 ms: each pause costs at least 4 ms in a worker). The .wav is made in one go with no pause (1.5 s for 300 takes): with pauses the .wav and the .mp3 took
  turns, and the .wav for the preview took 9 s instead of 1.5.
- Started only when Voice-over is first shown, and stopped with the export screen.
- Made the one way the sealed file can build in (lib/sealed.md).

# `src/lib/waveturn.ts`

Turns for working out a sound's waveform: at most two at once, the others wait in order (`waveTurn`).

- **Used by:** `screens/SoundWave.svelte` (Reuse a file's sound tiles), `screens/PlayerBar.svelte` (the player bar's
  waveform). **Tests:** `tests/unit/waveturn.test.ts`.

## Rules and pitfalls

- Each waveform reads its whole file and decodes it: a page of sounds on the network drive all decoding together
  was slow and took a lot of memory. A new waveform takes its turn here too.
- Free the turn on `ready`, on `error` and when the box goes, or the next waveform never starts. Freeing twice is
  harmless.

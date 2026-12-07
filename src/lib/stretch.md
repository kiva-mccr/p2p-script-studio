# `src/lib/stretch.ts`

Faster or slower at the same pitch (AU-15): WSOLA on the channels of a take. 30 ms pieces, half overlapped, each
moved up to 8 ms to fit the one before (a coarse look every 4th place, then a fine one), joined with a Hann window.

- **Used by:** `lib/voice.svelte.ts` (`Sound`, at a speed other than 1×). **Tests:** `tests/unit/stretch.test.ts`.

## Rules and pitfalls

- Runs on the page, all at once, on what's left of one take (a take is seconds long: a few tens of ms). A long take at
  an odd speed costs more; never feed it a whole script.
- Every channel is cut at the same places (found on their mix), so a stereo take stays in step.
- The first piece doesn't fade in: the take's own start would be lost otherwise. 1× returns copies, no stretching.
- Only tested on tones here (length, pitch and loudness kept from 0.25× to 4×); a real voice at 3× and 4× is unheard.

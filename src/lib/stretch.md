# `src/lib/stretch.ts`

Faster or slower at the same pitch (AU-15): WSOLA on the channels of a take. 30 ms pieces, half overlapped, each
moved up to 8 ms to fit the one before (a coarse look every 4th place, then a fine one), joined with a Hann window.

- **Used by:** `lib/video.ts` (a video's own sound at its edit's speed, in the video export). Takes no longer use
  it (AR-5): they play in an `<audio>`, which keeps the pitch itself (lib/takesound.md). **Tests:** `tests/unit/stretch.test.ts`.

## Rules and pitfalls

- Runs on the page, all at once, and is slow: 127 ms for 8 s of sound at 1.5×, 844 ms at 0.75× (timed in Node, AR-5).
  Fine for an export that shows its progress; never for something played.
- Every channel is cut at the same places (found on their mix), so a stereo take stays in step.
- The first piece doesn't fade in: the take's own start would be lost otherwise. 1× returns copies, no stretching.
- Only tested on tones here (length, pitch and loudness kept from 0.25× to 4×; length only at 0.05× and 40×, a
  clip's uncapped speed); a real voice at 3× and 4× is unheard.

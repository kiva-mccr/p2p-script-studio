# `src/lib/quiet.ts`

`quiet(stop)` waits until the person has not typed, pressed or scrolled for a second (`quiet-for` shortens it in
tests), so background work is done between bursts of typing (CR-5).

- **Used by:** `lib/preview.ts` (`warmThumbs`: a script's small picture copies, one per quiet moment).
  **Tests:** `tests/unit/quiet.test.ts`.

## Rules and pitfalls

- It listens on the window in the capture phase, passively, from its first use: a key in any box counts.
- For work nobody is waiting for. A picture on screen is made at once (`makePreview`), never behind `quiet`.
- One piece of work per call: ask again before the next, so a key during a piece puts off only what follows.

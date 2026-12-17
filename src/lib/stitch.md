# `src/lib/stitch.ts`

Stitches, step 1 (Kiva, 2026-12-17: "the whole idea is to make retiming automatic"; mock-up
https://claude.ai/artifact/4XF5PS6JqYzjVucGLGH5ek). A clip on top's start or end holds on to a spoken word, a row's
start or end, or another clip's start or end, and follows it when the script changes. This file is the core only:
`readStitch` / `writeStitch` (the words: `from "rises" to "clouds" fits`), `solve` (stitches into times: start,
seconds, pace, hold, cut, and the flags lost, loop, back), `wouldLoop` (so a screen can refuse a loop before it is
made), `wordTime` and `strained`.

- **Used by:** nothing yet. Written ahead of Kiva's Go so the build starts fast: wiring it in is the build's first
  step (`insetsOf` in lib/timeline.ts hands `solve` its clips as they play today and takes the times back; the
  `Inset` type gains `stitch`; `readChoices` and lib/placewords.ts pass a clip's words through `readStitch` first).
  **Tests:** `tests/unit/stitch.test.ts`.

## Rules and pitfalls

- It imports nothing (lib/timeline.ts will import it): `plain` is a copy of lib/timeline.ts's, keep the two the same.
- A stitch is an addition to today's words, never instead of them: `from 1.5 s for 6 s` stays written beside it and
  is where the clip plays when a stitch is lost (its word deleted, its row or clip gone), looped or backwards. Whoever
  writes a row refreshes those numbers from the solved times, so "lost" means "stays put".
- A Timeline line's parts are split on commas, so `fits` has no comma before it.
- A row is named by its id (`in row a1`, `row a1 end`), never its number: numbers shift when rows move.
- A clip is named by its file; with two uses of one file the first other one in the line's order is meant.
- `pace` is against how it plays unstitched (its edit's speed included), not against the raw file.
- `solve` never throws on a script typed by hand: a loop is left out on the clip that closes it (`loop`), an end
  before its start is left out (`back`), and a clip is never shorter than `LEAST` by a stitch.
- Not here yet: marked moments inside a clip (the app has no such marks today), beats, easing.

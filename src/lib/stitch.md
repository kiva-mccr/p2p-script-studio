# `src/lib/stitch.ts`

Stitches, step 1 (Kiva, 2026-12-17: "the whole idea is to make retiming automatic"; mock-up
https://claude.ai/artifact/4XF5PS6JqYzjVucGLGH5ek). A clip on top's start or end holds on to a spoken word, a row's
start or end, or another clip's start or end, and follows it when the script changes. This file is the core only:
`readStitch` / `writeStitch` (the words: `from "rises" to "clouds" fits`), `solve` (stitches into times: start,
seconds, pace, hold, cut, and the flags lost, loop, back), `wouldLoop` (so a screen can refuse a loop before it is
made), `wordTime` and `strained`.

- **Used by:** `lib/stitched.ts` (`solve`, wired into `insetsOf`), `lib/timeline.ts` (`inset …` words) and
  `lib/placewords.ts` (`place on top` words) read and write the words through `readStitch` / `writeStitch`.
  **Tests:** `tests/unit/stitch.test.ts`, `tests/unit/integrity.test.ts`.

## Rules and pitfalls

- It imports nothing (lib/timeline.ts and lib/placewords.ts import it): `plain` is a copy of lib/timeline.ts's, keep the two the same.
- A stitch is an addition to today's words, never instead of them: `from 1.5 s for 6 s` stays written beside it and
  is where the clip plays when a stitch is lost (its word deleted, its row or clip gone), looped or backwards. Whoever
  writes a row refreshes those numbers from the solved times, so "lost" means "stays put".
- A Timeline line's parts are split on commas, so `fits` has no comma before it.
- A row is named by its id (`in row a1`, `row a1 end`), never its number: numbers shift when rows move.
- A clip is named by its file; with two uses of one file the first other one in the line's order is meant.
- `pace` is against how it plays unstitched (its edit's speed included), not against the raw file.
- `solve` never throws on a script typed by hand: a loop is left out on the clip that closes it (`loop`), an end
  before its start is left out (`back`), and a clip is never shorter than `LEAST` by a stitch.
- Each end is worked out on its own (`startOf`, then `one` for the end), so following a clip's start while it follows
  your end is no loop; an end waits on its own start, so a start being worked out blocks both. `wouldLoop` asks the
  sum itself (one more loop than before means refuse).
- A lost, looped or backwards end plays `plain` (its `for`) and ` stops` (`stops`, its row's end) cuts it, exactly as
  unstitched: a clip that follows its end sees where it really ends.
- Paths with spaces: a quoted path at the start is never read; `readWith` drops a stitch whose leftover names no file;
  writers quote a path that would read as one (`looksStitched`). Still ambiguous: a hand-typed unquoted path like
  `walk to row end and back.mp4` (reads as a stitch); the app never writes one so.
- SW-4: a gap (`by`, seconds, below 0 = before) can sit on any anchor and is written in front of it (`0.3 s before
  "rises"`); a share of a row (`kind: 'part'`, `halfway through row a1`, `30% through row`). A gap of 0 is never
  written, so a stitch without one reads exactly as in SW-1. The row id after `through row` is any word but `to`,
  `from`, `fits` or `for` (ids are made of letters and digits, so a hand-typed id of those four would misread).
- Not here yet: marked moments inside a clip (the app has no such marks today), beats, easing.

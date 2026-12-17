# `src/lib/stitched.ts`

Stitches wired into the clips on top (SW-1a, Kiva's go 2026-12-17 18:26Z). `insetsOf` (lib/timeline.ts) lays the
clips out as they play unstitched, then, when any clip has a stitch, hands them to `stitchTops`, which builds the
sum's scene (each row's span and the words it says, `said` on the row's block; its own pictures' turns) and lets
lib/stitch.ts `solve` time them. `topEdit` is a clip on top's edit as it then plays; `endHeld` says whether a clip's
end is its stitch's.

- **Used by:** `lib/timeline.ts` (`insetsOf`), `lib/onscreen.ts` (`insetsAt`, the preview), `lib/editxml.ts` (`plan`,
  the MP4 and the XML). **Tests:** `tests/unit/integrity.test.ts` (stitched clips: preview against the export plan
  every quarter second, each video's moment included), `tests/unit/stitch.test.ts` (the sum).

## Rules and pitfalls

- One edit for all three outputs: a fitted stitch is the clip's edit with `fit` and `slot` (its stitched seconds
  before the script's end cuts it, so the pace stays when the end cuts it); an end stitch that keeps its speed drops
  the clip's own `fit` (row or turn). Anything that plays a clip on top goes through `topEdit`, never `inSlot` itself.
- An end stitch wins over `for`, ` stops` and Fit its turn; a start stitch over `from` and ` over run-on`. A lost,
  looped or backwards end falls back to the clip's own `for` (or length) and its ` stops` (handed to the sum as
  `plain` and `stops`), so "lost" means "stays put" and a clip following it sees where it really ends.
- Clips shorter than a moment are dropped after the stitches and before Fit its turn, as before stitches.
- A stitch carrying a clip past the script's end is not blocked: `beyond` says by how much (the timeline flags it red,
  Kiva 18:21Z) and the clip is cut at the end.
- Fit its turn runs after the stitches (in `insetsOf`), so a clip fitted to its place's next clip fits to that clip as
  stitched; a stitch on a fitted clip's end reads it before its fit. A loop between the two isn't possible to write.
- Word times are the row block's `said` (heard in its take, else estimated, as cuts on a word use them), so the preview
  and the exports agree: never estimate them again here.

# `src/lib/stitchspots.ts`

Stitches on the timeline (SW-1b, Kiva's go 2026-12-17 18:26Z, mock-up https://claude.ai/artifact/4XF5PS6JqYzjVucGLGH5ek):
`spotsOf` lists what an end can hold on to besides another clip's end (each row's start, a row's end where no row
starts, the words said in a row from its block's `said`); `roomy` keeps the words that have room at this zoom;
`anchorText` says a stitch on screen (its gap left to the panel); halfway through each row where nothing is said (SW-4,
`kind: 'part'`); `stitchLine`, `fitsLine` and `gapLine` (SW-4) write a clip's row line with an end stitched, let go,
or its fit switched.

- **Used by:** `screens/TimelineTracks.svelte` (spots, writes), `screens/InsetStack.svelte` (`roomy`),
  `screens/ClipStitches.svelte` (`anchorText`). **Tests:** `tests/unit/stitchspots.test.ts`, `tests/e2e/stitch.spec.ts`.

## Rules and pitfalls

- A spot's stitch is made for the clip's own row (`anchor(own)`): a word or edge in the clip's row names no row, so
  it still means that row if the row's id ever changes; in another row it names it by id.
- A repeated word is stitched by the time it is said (`"as" #2`); if an earlier "as" is added later it moves to the
  wrong one (hand-off flaw 5, no cheap fix).
- Every write refreshes `from` and `for` from where the clip plays now, so a stitch that later finds nothing leaves
  it there ("lost stays put"). A start in an earlier row than its own writes `from 0 s` (its row's start).
- A loop is refused before it is written (`stitchLine` returns null); the screens say so and nothing changes.
- Let go from the panel (or a double-click on the end): a start stays where it is; an end plays its own length. A
  dragged end keeps the length it was dragged to (`keep`).
- The loop check builds the clips in line order (rows as laid out, then each row's own), as insetsOf hands them to
  the sum: `insets` come sorted by start, and a file used twice would otherwise name a different use (KP-70). Pass
  `order` (the blocks' ids) to `stitchLine`.

# `src/screens/ClipStitches.svelte`

A clip on top's stitches in its panel (SW-1b, the mock-up's "Timing part", under InsetPanel's three columns): for
each end, what it holds on to (a button: click it, then click a word, a row's edge or another clip's end on the
timeline; the same `picking` as a click on the end handle) and Let go; Keeps its speed or Fits (a video with a
stitch); its speed as it plays (blue slower, amber faster, red with "far from its own speed" outside half to double);
a gap on each stitched end (SW-4: seconds typed, `before` / `after` a link that switches it; before until set
otherwise); and red notes for a stitch that found nothing, a loop, an end before its start, and a clip carried past the end.

- **Used by:** `screens/InsetPanel.svelte`. **Tests:** `tests/e2e/stitch.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It keeps nothing: Let go and the fit go out through `onLetGo` / `onFits` (lib/stitchspots.ts writes them).
- Any speed is allowed (Kiva's uncapped speeds); outside half to double it is only flagged (`strained`).
- What a stitch says is `data-hide` (the script's words and file names).

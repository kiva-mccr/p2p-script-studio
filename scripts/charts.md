# `scripts/charts.ts`

The charts of the `speed-readings` branch's README (RM-3, the user picked Vega-Lite images over Mermaid, 2026-12-11):
`sizeSpec` for counts over every merge (lines, functions, files, tokens, sensors: a shaded line, the newest value in
the title, the change since the first), `speedSpec` for the speed session's noisy times (a grey dot a merge, the
median over nine merges as a line). `svg` draws a spec headless with Vega (BSD-3), no browser or canvas. Called by
scripts/readings.ts; tested in tests/unit/readings.test.ts.

## Rules and pitfalls
- Vega and Vega-Lite are dev dependencies, pinned exactly; Speed's save job installs them with `npm ci
  --ignore-scripts` and draws in a step that holds no token.
- A size chart's scale runs from its own lowest to highest value (plus 8%), so small changes look big; an area mark
  would start at zero, so its bottom (`y2`) is set to the scale's bottom.
- vega 6.4.1 was published without its build folder (2026-12-10): check a new version imports before pinning it.

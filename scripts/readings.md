# `scripts/readings.ts`

The `speed-readings` branch's README (RM-2 and RM-3, the user asked 2026-12-11 to see the roadmap on GitHub): the
steps being worked on and next (the branch's steps.json: names only, published from the private plan by the roadmap
folder's sync), the newest merges with their PR titles, and charts as SVG images (scripts/charts.md) of the app's
size (scripts/tally-before.csv, then tally.csv, scripts/tally.md) and the speed session's headline sensors
(index.csv, scripts/speed.md). Speed's save job writes it after adding each merge's lines:
`node --experimental-strip-types scripts/readings.ts <the branch's folder>`. Tested in tests/unit/readings.test.ts.

## Rules and pitfalls
- Public: step names only (the user's pick); the plan's notes and the news written for the user stay in the
  project's private roadmap folder, never here.
- A step drops off once a merged PR's title names its ID (`PB-15`, `AR-7a`); a step with no ID stays until the
  plan drops it. steps.json changes show from the next merge, when the README is written again.
- PR titles are escaped (`plain`) so a title can't become a link, emphasis or HTML in the README.
- tally-before.csv holds the size numbers measured before tally.csv began (PR 602 and earlier); never edit it.

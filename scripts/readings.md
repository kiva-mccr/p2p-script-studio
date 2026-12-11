# `scripts/readings.ts`

The `speed-readings` branch's README (RM-2, the user asked 2026-12-11 to see news and charts on GitHub): the newest
merges with their PR titles, and Mermaid line charts that GitHub draws itself, of the app's size (tally.csv,
scripts/tally.md) and the speed session's headline sensors (index.csv, scripts/speed.md). Speed's save job writes it
after adding each merge's lines. Tested in tests/unit/readings.test.ts.

## Rules and pitfalls
- Public: it shows only what the merged PRs already show. Plans, the Next lane and news written for the user stay
  in the project's private roadmap folder, never here.
- PR titles are escaped (`plain`) so a title can't become a link, emphasis or HTML in the README.
- A chart covers the newest 40 merges that have the column, from its own lowest to highest value, so small changes
  look big; a column with fewer than two values gets no chart.
- Mermaid's `xychart-beta` is what GitHub renders; its x-axis labels are the PR numbers, and a merge
  with no PR is named by its short commit after an `@` (CR-12: its hash's digits alone read as a PR that never was).

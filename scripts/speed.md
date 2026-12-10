# `scripts/speed.ts`

The speed readings (AR-13, tests/speed/README.md, tests/unit/speedreadings.test.ts). `sum` turns the speed session's runs (`speed-results/<rate>x-<run>.json`,
each reading's name and ms) into each sensor's median, p95 and readings a run at each rate, plus the sensors named in
the code that the session never reached. `compare` prints a Markdown table per rate against main's latest sum,
biggest real changes first. `row` and `header` make `index.csv` on the `speed-readings` branch (the headline
sensors' medians, one line a merge). Run by `.github/workflows/speed.yml`.

## Rules and pitfalls
- A change is real only when it is 20% or more, over 2 ms on one side, and every run of one side is beyond every
  run of the other (each sensor keeps each run's median, `runs`); otherwise `~`. On the same machine and the same
  code, sensors read once a run still swung 20-30% (2026-12-09); with the runs rule, none counted. It is never a
  failing check.
- Different machines differ by up to 2× (the first three merges, 2026-12-09, on code that didn't touch those
  sensors): that's why a PR runs main beside itself. index.csv's lines are each from their own machine.
- The save job queues by `concurrency`; GitHub keeps one waiting job a group, so three merges within minutes can lose
  the middle one's line.
- Sensors are summed by name, not by path: a path changes whenever code moves, the name stays.
- `namedSensors` finds names given as a quoted string; a name made at run time ("tab: …" from a variable) can't be
  found, so the "not reached" list may miss a few.
- index.csv's columns are fixed by `HEADLINE`: add a sensor at the end, never in the middle, or old lines shift.
- Plain Node 22 (`--experimental-strip-types`), no build: imports keep their `.ts` extension.

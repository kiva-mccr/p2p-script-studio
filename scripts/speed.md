# `scripts/speed.ts`

The speed readings (AR-13, tests/speed/README.md, tests/unit/speedreadings.test.ts). `sum` turns the speed session's runs (`speed-results/<rate>x-<run>.json`,
each reading's name and ms) into each sensor's median, p95 and readings a run at each rate, plus the sensors named in
the code that the session never reached. `compare` prints a Markdown table per rate against main's latest sum,
biggest real changes first. `row` and `header` make `index.csv` on the `speed-readings` branch (the headline
sensors' medians, one line a merge). Run by `.github/workflows/speed.yml`.

## Rules and pitfalls
- A change under 20%, or a time under 2 ms either side, is shown with `~`: GitHub's machines vary that much from run
  to run on the same code. It is never a failing check.
- Sensors are summed by name, not by path: a path changes whenever code moves, the name stays.
- `namedSensors` finds names given as a quoted string; a name made at run time ("tab: …" from a variable) can't be
  found, so the "not reached" list may miss a few.
- index.csv's columns are fixed by `HEADLINE`: add a sensor at the end, never in the middle, or old lines shift.
- Plain Node 22 (`--experimental-strip-types`), no build: imports keep their `.ts` extension.

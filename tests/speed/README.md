# tests/speed: the speed session (work in progress, 2026-12-09)

`npm run speed` plays one fixed session on the made-up 240-row script (tests/e2e/long.ts) with the sensors on:
open, record three takes, type, scroll to the end and back, every tab, Play, Find, Settings, three export formats.
Three runs at full speed and three with the processor slowed 4× (about 3 minutes here). Each run's readings
(name, ms) go to `speed-results/<rate>x-<run>.json`; a run touches about 45 of the 82 sensors.

Next: `scripts/speed.ts` (sum up per sensor: median, p95, count, at 1× and 4×; compare two summaries as a table),
its unit test, and `.github/workflows/speed.yml` (every PR and merge to main; a merge saves its summary on the
`speed-readings` branch; a PR shows the table against main's latest in the job summary; never blocks a merge).

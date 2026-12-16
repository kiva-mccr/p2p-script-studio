# tests/speed: the speed session (AR-13)

`npm run speed` plays one fixed session on the made-up 240-row script (tests/e2e/long.ts) with the sensors on from
the first line: open, record three takes, type a sentence, scroll to the end and back, every tab, Play, Find,
Settings, three export formats. Three runs at full speed and three with the processor slowed 4× (Chromium's CPU
throttling), one at a time (about 3 minutes in this container). Each run's readings (name, ms) go to
`speed-results/<rate>x-<run>.json`; `scripts/speed.ts sum speed-results` sums them up. A run reaches about 45 of the
sensors; the sum lists the rest.

With `SPEED_MAIN_DIR` (a folder holding main's build; the Speed workflow sets it on a pull request), main is
served on 4174 too and the two take turns, run by run, on the same machine: results in `speed-results/main/` and
`speed-results/this/`. Without it, only `this`.

Not in `npm run e2e` (its own config, `playwright.speed.config.ts`): it measures, it doesn't check behaviour.

"open: freezes" (AR-10d) is the session's own, not a sensor's: every freeze from "open script" starting until a second
after it ends, added up, one reading a run.

## Rules and pitfalls
- Keep the session fixed: a new step makes every sensor it touches jump in the comparison. Add steps rarely, at the
  end, and say so in the PR.
- A session main can't play (a step added since) fails main's side only; the table then shows the sensors as new.
- Scroll with the wheel until the page's end, not a fixed count: row heights change with the code.
- Scroll back up until the top too, not the same count (KP-53): rows above get their real heights on the way, the
  count stops short, Write keeps that place on return, and row 1 is no longer drawn.

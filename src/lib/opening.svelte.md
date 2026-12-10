# opening.svelte.ts

`opens(name, ready?)`: the sensor every screen, tab, panel and window carries (the user, 2026-12-09: "make sure we
have sensors for all the existing tabs and interactions that could cause significant delays"). A reading runs from the
key or click that opened it until `ready()` is true and the next frame is drawn: what the person waits for.

## Rules and pitfalls
- Call it as the component starts (it makes effects). Off, it is one test and nothing else. `shows(name, when)` is
  for something that stays mounted and opens inside it (Feedback's panel, the tour's steps, Write kept aside by
  TS-1); it looks at whether the sensors are on each time, since it may have been mounted before they were.
- `ready` is what the screen waits for before it is of use (History's versions read, the list's scripts), not every
  late part; leave it out when the first frame is the whole of it.
- Closed before ready, the reading is kept with `left: true` (someone gave up waiting).
- Names: "screen: …", "tab: …", "panel: …", "window: …". `tests/unit/opening.test.ts` checks every tab and every
  `<Window>` has one.

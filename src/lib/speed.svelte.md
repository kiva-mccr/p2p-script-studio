# `src/lib/speed.svelte.ts`

Playback speed (AU-15): `playback.rate` (what plays now) and `playback.shown` (the top bar's badge), the slider's
`STOPS`, reading a typed speed (`readRate`) and writing one (`rateText`, always two places).

- **Used by:** `screens/Speed.svelte` (the slider and value), `screens/Header.svelte` (the badge),
  `lib/play.svelte.ts`, `screens/Editor.svelte` (hands a change to the player), `screens/PreviewShot.svelte` (clips).
  **Tests:** `tests/unit/speed.test.ts`, `tests/e2e/speed.spec.ts`.

## Rules and pitfalls

- `shown` waits while the slider is held (`setRate(rate, true)`) and catches up on `release`, so the badge doesn't
  come and go as the slider is dragged through 1× (the user's ask). Saving to localStorage (`play-speed`) waits too.
- Always two places (1.00×): the user's pick, so the value and its × never move as the speed changes.
- The stops are evenly spaced on the slider, not by value: `placeOf` puts a typed speed between its two stops.
- `readRate(text, min, max)`: a clip's speed (EditClip) passes its own wider bounds; `placeOf` puts a speed past 4× at
  the slider's end (it put it at the start).
- 1× is stored as nothing, so a browser left at normal speed keeps no key.

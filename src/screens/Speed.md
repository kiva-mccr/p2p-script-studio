# `src/screens/Speed.svelte`

The playback speed on the timeline's bar (AU-15, mock-up agreed by the user): a slider stopping at 0.25 to 4, and the
value; a double-click on the value turns it into a box to type any speed from 0.25 to 4 (`min` / `max`: a clip's
own, wider, 0.05 to 1000; past 4× the thumb sits at the end and the value widens).

- **Used by:** `screens/TimelineView.svelte`, the timeline bar's View panel (SB-24), with something to play; `EditClip.svelte`
  with `rate` and `onRate` for one video's speed (AS-5), which leaves the script's speed alone. **Tests:** `tests/e2e/speed.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The slider is `step="any"` so a typed speed between two stops sits between them; `oninput` snaps to the nearest
  stop and puts the thumb back on it at once. Svelte sets `value` only when the speed changes, so without that the
  thumb followed the mouse between stops and jumped only on a new stop: a jittery drag (issue #422).
- Held (pointer down) the top bar's badge waits; `change`, `pointerup` or blur let go (`release`).
- A typed speed: Enter, Tab or a click away keeps it, Esc doesn't; a wrong one goes to the page's notice
  (`onNotice`), never a browser dialog.

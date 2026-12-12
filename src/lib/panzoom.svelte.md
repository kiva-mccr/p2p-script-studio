# `src/lib/panzoom.svelte.ts`

History's timeline moves like a map (Kiva, 2026-12-11, mock-up https://claude.ai/artifact/SNefW8gii6byhDt9nuG8FW,
take 2, option C, 2×): a drag on its empty space moves it any way, the wheel or a trackpad's pinch zooms smoothly
round the pointer, − + Fit glide there. The gestures are **d3-zoom** (ISC, the D3 project): the pan-zoom libraries
that only magnify (panzoom, @panzoom/panzoom, svg-pan-zoom) can't keep dots and text from growing with the zoom.
`PanZoom.t` is d3-zoom's transform; screens/HistoryTree.svelte draws with it: the box is moved and scaled by `t.k`, and
each dot, name and label in it is scaled back by `--s` (`grows(k) / k`) round its own anchor, so places spread by
k while dots and text grow only by `grows(k)` (k^⅓: 2× at the most zoom, 8×).

- **Used by:** `screens/HistoryTree.svelte`. **Tests:** `tests/unit/panzoom.test.ts`, `tests/e2e/history.spec.ts`
  (the zoom tests).

## Rules and pitfalls

- A drag never starts on a dot, a name, the zoom buttons or a field (`still`, `moves`): they keep their own clicks
  and drags (the base's ring, renaming). The wheel zooms over them all the same.
- Double-click is left to the names (renaming): d3-zoom's double-click zoom is off.
- A wheel that was scrolling the page carries on scrolling it until it pauses (`pageWheels`, lib/wheelzoom.ts, the
  video timeline's brake); a wheel out at the end of the zoom is let through to the page by d3-zoom itself. A pinch
  is always kept from zooming the whole page.
- `size` must not track `t`: d3-zoom calls back with the transform it sets, and an effect that reads `t` through it
  runs again on every move, which interrupts − + Fit's glide on its first frame. It is `untrack`ed.
- The drawing is laid out as at k 1 (`layout`'s `z` = k / f only lets squeezed dots and their labels show once they
  have the room): a place in it is the pointer's place in the box over k (the base drag does this).
- `d3-transition` is imported for its side effect (a selection's `transition()`): keep the import.
- `show` (KP-15, a dot reached with the keyboard) glides with its own tween, never `translateTo` in a transition:
  d3-zoom's glide (`interpolateZoom`) zooms out and back in on the way, and the zoom level must stay. The transition
  has its own name (`SHOW`), because each step's `zoom.transform` interrupts the unnamed one (it stopped after 1 px);
  so a wheel or drag (`start` with a `sourceEvent`) interrupts it by name.

# `src/lib/wheelzoom.ts`

A plain wheel zooms the timeline, braked (AR-7d, the user's pick 6C, mock-up
https://claude.ai/artifact/FhrfW7uojamXXDRND9j3pq): `use:wheelZoom` on the tracks' scroll box
(screens/TimelineTracks.svelte), with the Timeline's `zoomBy` steps (×2, as − and +). `wheelDoes` is the choice, pure.

- **Used by:** `screens/TimelineTracks.svelte`; `pageWheels` (the brake below) also by lib/panzoom.svelte.ts. **Tests:** `tests/unit/wheelzoom.test.ts`, `tests/e2e/timeline.spec.ts`.

## Rules and pitfalls

- Shift+wheel and a sideways trackpad swipe are left to the browser: it scrolls the tracks, as before.
- A wheel within `PASS` (400 ms) of one anywhere else on the page carries on scrolling the page, and each one renews
  the window, so a long scroll passes through the drawer until the wheel pauses. Heard on the window in the capture
  phase, passive.
- At most one step per `STEP` (330 ms): the wheels in between are swallowed (`preventDefault`), never left to scroll
  the page, so a fast turn never zooms many steps or jerks the page.
- Round the pointer: the share of the whole under it is kept, and set back a frame later, once the new width is drawn.
- A step at the end (whole, or `ZOOM_MAX`) still swallows the wheel, without starting the brake.
- The tracks' own wheel listener (lib/timelinescroll: "scrolled by hand") still hears it, so a zoom while playing
  holds the follow off for a few seconds, as a scroll does.
- Ctrl+wheel (and a trackpad's pinch, which Chrome sends as one) zooms the same, braked, so the browser's page zoom
  never starts over the tracks.

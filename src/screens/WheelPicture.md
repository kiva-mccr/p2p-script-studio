# `src/screens/WheelPicture.svelte`

The working picture of the `wheel-zoom` helper in Settings › Help and helpers (HP-5): a made-up timeline that a plain wheel
really zooms and Shift+wheel scrolls. `on`: "Wheel zooms · Shift+wheel scrolls" beside − +; without, nothing says so.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The wheel is the timeline's own `wheelZoom` (lib/wheelzoom.md), brake and all: a wheel that was scrolling
  Settings carries on through the picture until it pauses, as on the real timeline.
- The two pictures sit one over the other (HelperSettings' `wide`): side by side the words were cut to "W…".
- The words' place is kept when they are off, so − + sit at the same end in both pictures.
- The tracks have class `thing`, so a double-click on them never switches the helper (HelperSettings' `pick`).
- Nothing here touches a script or the real timeline's zoom.

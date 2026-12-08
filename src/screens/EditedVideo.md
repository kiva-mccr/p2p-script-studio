# `src/screens/EditedVideo.svelte`

A video played as its edit says (AS-5): from the cut's start to its end, at its speed (times the script's playback
speed on the timeline), muted, backwards, cropped or flattened. Paused, a still shows cropped the same way.

- **Used by:** `screens/Preview.svelte` (an edited tile), `PreviewShot.svelte` (the timeline's preview),
  not the Edit window (it plays its own stage video in place). **Tests:** `tests/e2e/clipedit.spec.ts`.

## Rules and pitfalls

- Crops are a CSS `matrix3d` on the `<video>` drawn at the file's own size (transform-origin 0 0), inside a box of the
  cropped picture's shape: the GPU straightens it, nothing is drawn by script.
- Browsers can't play backwards: reversed, the element stays paused and is stepped back a frame at a time as the clock
  runs (it can look choppy on long HD clips); it is always muted then.
- The end of the cut is watched every animation frame, as `timeupdate` comes only four times a second.
- `onReady` comes once it has sought to the cut's start, which is when the timeline's preview shows the new layer.
- Only a video with sound takes its turn (`claimMedia`, AU-13). The timeline's preview is `muted` and plays under the
  script's player: claiming there paused the script about a second into playing (Kiva, 2026-12-08).

# `src/lib/clipmedia.ts`

Drawing and measuring for the video Edit window (AS-5), split out of `screens/EditClip.svelte` in CU-2:
`fullLength` (a video element's length, also used by `EditedVideo.svelte`), `drawStills` (the filmstrip's ten stills)
and `drawLoupe` (the magnifier while a crop corner is placed).

- **Used by:** `screens/EditClip.svelte`, `screens/EditedVideo.svelte`. **Tests:** `tests/e2e/clipedit.spec.ts`.

## Rules and pitfalls

- A recorded webm says its length is Infinity until asked for a time past its end: `fullLength` seeks far ahead and
  waits for `durationchange`, at most 3 s, then gives 0 if it still doesn't know.
- `drawStills` uses a second, hidden, muted copy of the file, so the stage's playhead never moves; it is emptied after.
- `drawLoupe` is called from an `$effect`: what it reads (the crop's corners, the size, the picture's width) is what
  redraws it.

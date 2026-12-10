# `src/lib/clipmedia.ts`

Drawing for the video Edit window (AS-5), split out of `screens/EditClip.svelte` in CU-2:
`drawStills` (the filmstrip's ten stills)
and `drawLoupe` (the magnifier while a crop corner is placed).

- **Used by:** `screens/EditClip.svelte`. **Tests:** `tests/e2e/clipedit.spec.ts`.

## Rules and pitfalls

- `drawStills` uses a second, hidden, muted copy of the file, so the stage's playhead never moves; it is emptied after.
- PB-7: each still is drawn from a bitmap taken once the sought frame is really there (`onFrame`, lib/preview.ts):
  drawn right after `seeked`, a busy page could leave a blank. Tested by clipedit.spec with `slowFrames`.
- `drawLoupe` is called from an `$effect`: what it reads (the crop's corners, the size, the picture's width) is what
  redraws it.

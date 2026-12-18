# `src/screens/SplatShot.svelte`

A Gaussian splat in the timeline's playing preview (GS-1): drawn live on its own canvas from the row's view, which
the preview's stage (lib/shotstage.ts) copies as it does a reversed clip's frames: a `frame` event after each change.

- **Used by:** `screens/PreviewShot.svelte`. **Tests:** `tests/e2e/splat.spec.ts` (the preview's colours).
- **Tour:** none.

## Rules and pitfalls

- `onCanvas` hands the canvas to the stage only once its first whole picture is drawn (`settled`), then `onReady`:
  the shot's layer comes to the top only then, as a video's does on its first frame. A file that can't be read
  calls `onReady` alone, so the shot isn't held up (the 1 s fallback would come anyway).
- Its canvas keeps its picture (`kept`): the stage copies it in its own frame, after the browser may have shown it.
- Where the browser has no WebGL for Pixi the layers show as themselves, and so does this canvas.

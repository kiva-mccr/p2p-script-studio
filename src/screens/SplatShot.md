# `src/screens/SplatShot.svelte`

A Gaussian splat in the timeline's playing preview (GS-1): drawn live on its own canvas from the row's view, which
the preview's stage (lib/shotstage.ts) copies as it does a reversed clip's frames: a `frame` event after each change.

- **Used by:** `screens/PreviewShot.svelte`. **Tests:** `tests/e2e/splat.spec.ts` (the preview's colours).
- **Tour:** none.

## Rules and pitfalls

- `onCanvas` hands the canvas to the stage only once its first whole picture is drawn (`settled`), then `onReady`:
  the shot's layer comes to the top only then, as a video's does on its first frame. A file that can't be read
  calls `onReady` alone, so the shot isn't held up (the 1 s fallback would come anyway).
- KP-89: one that can't be drawn (a damaged file, or the graphics card took the canvas back) calls `onFail` first,
  so the preview says so rather than show black.
- Its canvas keeps its picture (`kept`): the stage copies it in its own frame, after the browser may have shown it.
- Where the browser has no WebGL for Pixi the layers show as themselves, and so does this canvas.
- GS-2: with an `end` and `seconds` (its turn, `slot`), the view is the move's at `at`, and on by its own clock
  while `playing`, times the playback `rate` (`data-running` set meanwhile). `at` undefined (the shot going out)
  keeps the last view rather than jumping to the start.
- Playing stops asking for frames at the end view and drops `data-running`: held there for the rest of the shot it
  was redrawn and copied 60 times a second for nothing (review).

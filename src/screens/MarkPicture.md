# `src/screens/MarkPicture.svelte`

Feedback's picture with marks on it (AP-78): the `<img>` and an SVG over it the same size; a click puts a ring, a drag
draws a line (lib/drawn.ts). `marks` is bound to Feedback, which owns Undo, Clear and the copy.

- **Used by:** `Feedback.svelte`. **Tests:** `tests/e2e/feedback.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The press is captured (`setPointerCapture`), so a drag that leaves the picture still ends as one line.
- `touch-action: none` and `draggable="false"`: else the browser drags the picture or scrolls instead of drawing.
- The SVG is drawn only once the picture has loaded: its viewBox is the picture's own size.

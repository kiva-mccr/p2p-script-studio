# `src/lib/drawn.ts`

Marks on Feedback's picture (AP-78, Kiva's pick, 2026-12-10): `markFrom` turns a press, its moves and its release into
a ring (a click) or a line (a drag); `linePath` draws a line's outline with perfect-freehand (MIT); `withMarks` puts
the marks on the picture's PNG for the clipboard.

- **Used by:** `screens/MarkPicture.svelte`, `screens/Feedback.svelte`. **Tests:** `tests/unit/drawn.test.ts`,
  `tests/e2e/feedback.spec.ts`.

## Rules and pitfalls

- Marks are in the picture's own pixels, not the screen's: the picture shows shrunk in the box, and the copy is full
  size, so a ring lands on the same spot in both. Sizes (ring radius, pen width) are set in screen pixels at the press
  and kept with the mark, so the copy looks as the box did.
- A line is a filled outline (perfect-freehand's stroke), not a stroked path: the same `d` draws in SVG and on the
  canvas (`Path2D`).
- The colour is the app's `--accent`, read from the page for the canvas: blue stands apart from the orange outline.

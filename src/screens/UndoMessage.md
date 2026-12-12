# `src/screens/UndoMessage.svelte`

What an Undo offer says and its button: the words (with the broom for files moved out, AS-3, and a name covered in
Feedback's picture), then Undo or the offer's own label. Written once for every place that shows an offer.

- **Used by:** `screens/Toasts.svelte` (the script's toast), `screens/People.svelte` (inside the window).
  **Tests:** `tests/unit/people.test.ts`, the Undo tests in `tests/e2e/editor.spec.ts` and the others that click Undo.
- **Tour:** none.

## Rules and pitfalls

- The box around it is the caller's, with `data-undo` on it, or clicking Undo would close the offer first
  (lib/undo.md). Its look (`.banner`, `.undo`) stays with the caller; the words' `p` is styled from there.
- `name` goes in `data-hide` (AP-65): it is a file's or a person's name.

# `src/lib/quotehit.ts`

A click on a comment's highlighted words goes to its card (RV-29): which comments' words are under the mouse
(`onWords`), which card to go to when several share them (`nextOf`), and the card's yellow flash (`flash`).

- **Used by:** `screens/Review.svelte` (cells), `screens/WriteRow.svelte` (Dialogue and On screen),
  `screens/ReviewComments.svelte` and `screens/Comments.svelte` (the flash). **Tests:** `tests/unit/quotehit.test.ts`,
  `tests/e2e/quoteclick.spec.ts`.

## Rules and pitfalls

- Words are hit by their drawn boxes (`getClientRects`), not by a caret from the point: the highlights are CSS
  highlights, so there is no element to click, and a caret between two letters at a quote's edge would be ambiguous.
- Comments sharing the words are all lit (the user's choice, 2026-12-02); each click goes to the next, and only that
  card flashes. Picking a card any other way (a click on it, the keys) lets go of the others.
- A drag that selects words is a selection, never a jump: the click is ignored when the selection isn't collapsed.
- The flash is a Web Animation on the card's background, so it needs no CSS in the card's file and ends on the
  card's own colour (lit or not).

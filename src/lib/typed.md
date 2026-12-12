# `src/lib/typed.ts`

A reply or an edit being typed in a comment card, kept while the card is out of the page (DK-3, the user's go,
2026-12-11: moving the Comments tab to the other side made its cards again, and a half-typed reply was lost). A card
with a reply or edit box open keeps its words and files here as they are typed (`keepTyped`); the next card made for
that comment starts from them (`typedOf`) and opens the same box.

- **Used by:** `screens/CommentCard.svelte`. **Tests:** `tests/unit/typed.test.ts`, `tests/e2e/docks.spec.ts`.

## Rules and pitfalls

- In memory only, for this visit: nothing goes to the browser's storage or the folder (Review's unsent comments are
  the ones kept between visits, lib/drafts.md).
- Kept only while a box is open: Cancel, a sent reply and a saved edit close the box, and the card then clears it.
- Kept as it is typed, never when the card goes: the new side's card is made before the old one is taken away, so
  a hand-over at the end came too late (the first try, 2026-12-11).
- What is kept is a copy (`$state.snapshot`, the files' list copied): never the card's own state.
- It covers every way a card leaves the page with a box open: the tab carried or sent to the other side, its side
  folded, Write to Review and back.

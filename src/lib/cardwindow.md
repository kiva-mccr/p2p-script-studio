# `src/lib/cardwindow.svelte.ts`

Only the comment cards near the list's view are in the page (AR-1b; the user: "we can't forget about comment cards
in the long run"). In a list of more than 40 cards (`cards-window-from`), a card more than 1,000 px from the view is
an empty box (`.far-card`) in its slot, of the height the card last had (150 px until drawn once). A shorter list
draws every card, as before. The window is the rows' own (`lib/nearwindow.md`).

- **Used by:** `screens/ReviewComments.svelte` and `screens/Comments.svelte` (`cardWindow()`, `cardsAre`),
  `screens/Editor.svelte` (`drawCard`, from the list before Approve and from History).
  **Tests:** `tests/e2e/longcards.spec.ts`.

## Rules and pitfalls

- Every card keeps its slot (`.slot`, with `data-card`, `{@attach cards.near}` and `out:slideAway`), so the list is
  as long as before and the count, sorting and sliding away don't know about the window. The slot draws the box
  while `cards.isFar(id)`, else the `CommentCard`.
- Code that looks for a card in the page (`article[data-id]`) draws it first: `await cards.draw(id)` inside its
  list, `await drawCard(id)` from outside. Code that only scrolls to it can use the slot (`[data-card]`).
- A card keeps its own reply and edit boxes, what is typed in them, its unfolded reason and the button being
  written; a box has none. So a card with a `form`, a `.busy` button, something `aria-expanded="true"` or the cursor
  in it is never made a box (`held`). A new thing a card keeps in itself must show in `held` too.
- `cardsAre` gets every card the list can show (open, on hold, resolved), folded or not: a folded group's slots are
  not in the page, and its cards are drawn as they come near once it is unfolded.
- e2e tests have short lists, all drawn; `cards-window-from` lowers the limit for a test that wants it.
- Measured (perf/ar-1b in the project's files, made-up 300 rows and 221 open cards, test Chromium): Review's page
  4,348 to 1,540 elements; a selected word to the screen 20 to 12 ms, slowed 4× about 120 to between 85 and 110 ms (runs differ that much). What is left
  there is the comment box growing open and the click picking the row for the player, not the cards.

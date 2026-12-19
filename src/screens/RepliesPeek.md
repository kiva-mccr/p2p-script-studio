# `src/screens/RepliesPeek.svelte`

A picture of the script list's "Replies to you" (For me), shown in Meet the helpers' card for where replies show
(TR-4): the tour can't open the list, which would leave the script, so the card shows it, drawn by `ListReplies`.

- **Used by:** `screens/Tour.svelte`, for a card whose `tourStep` line says `peek: 'replies'`. **Tests:**
  `tests/e2e/meet.spec.ts`.
- **Tour:** none (it is drawn in a tour card).

## Rules and pitfalls

- `inert`, hidden from screen readers, and its links go nowhere: it is a picture. Its names are made up and must not
  be the example script's words (helpers-pass rule).

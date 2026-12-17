# `src/screens/UndoWarn.svelte`

Under a new comment's box in Review (#787, the user's picks; playable mock-up
https://claude.ai/artifact/5g9Kt9tRGk2oPRi5XhfJ8n): when the selected words are ones an earlier comment's or
suggestion's change put in (anyone's, `mayUndo` in lib/undoes.ts), one warning box: "This may undo Ana's comment of
3 Dec: the line changed from "tiny" to "food" for it. See it", and inside it the line's earlier wordings of the
selected words (History's versions, `wordings`), the words now last; a click on one turns the comment into a
suggestion of those words (ReviewComments `pickWording`).

- **Used by:** `screens/ReviewComments.svelte`. **Tests:** `tests/unit/undoes.test.ts`, `tests/e2e/review.spec.ts` (#787).
- **Tour:** none.

## Rules and pitfalls

- It never blocks Add comment: a reviewer may mean to go back.
- History is read only once there is something to warn about (`past`), and a reply that comes after the selection
  moved on is dropped.
- `words={false}` while suggesting: Pick from before (SuggestPast) already lists the wordings.
- Only the newest earlier change is named, to keep the box short.

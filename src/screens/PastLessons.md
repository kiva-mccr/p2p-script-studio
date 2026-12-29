# `src/screens/PastLessons.svelte`

The pre-screen's matches in Write's Comments tab (WL-2a, Kiva's pick 2026-12-25, mock-up
https://claude.ai/artifact/3kDfH3y1623JeKp1yikPBB): one folded line under the comments, "Past lessons · 3 may apply".
Unfolded, a dashed card per match: its row, the lesson (or what an accepted suggestion changed), the words it matched
on and the script it came from, with Open lesson (a lesson with a page, in Write) and Doesn't apply.

- **Used by:** `screens/Comments.svelte`. **Tests:** `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing is drawn while there is no match: no empty line.
- A click on a card goes to its row (`onShow`) and marks its words stronger there (WL-2e, lib/notemarks.svelte.md); the buttons stop the click there.
- Doesn't apply offers the one Undo; a write that fails says so in a Notice.
- The lesson, the matched words and the script's name are people's words: `data-hide`.
- Not in Review: its comments list has no line for this yet.
- WL-2f: an assistant's flags are cards in the same list (Kiva's pick 2026-12-28: never comments, so they stay out of
  the open-comment counts), after the matches, tagged "from the assistant" with a sparkles mark. Its words are drawn
  as text only; a swap is shown as words with no button: nothing on the card changes the script.
- WL-2g: a flag that goes by a rule of a picked wiki page says "lesson from" the page's title and the rule, with Open page.
- WL-2e: while the list is open, the words its cards are about are marked in the rows, blue and dashed as on the card
  (`.words`); an assistant's note with no words says "On the whole row" and its row gets a line at its edge.
- WL-4 (Kiva's picks 2026-12-28, mock-up https://claude.ai/artifact/2gJwa1pJjYsrxtvgqy8MmW): Discard assistant's notes,
  at the top of the open list and only while it has any, clears the pasted notes for everyone, with the one Undo and
  no question first. The app's own matches stay: they come from saved lessons and can't be pasted again.
- WL-5 (Kiva's picks 2026-12-28, mock-up https://claude.ai/artifact/32D35Rr7dDLETnUhEwjnzx): a note has a comment's
  bookmark (LessonMark.svelte; not one that goes by a lesson or rule with a page, which has Open) and Resolve; resolved
  notes fold under "Resolved" at the list's end, still to save as a lesson. Reopen only while the row has the words:
  with them edited away the note would be resolved again at once. The words marked in the rows are the open notes' only.
- With only resolved notes left the line says "Past lessons · 2 resolved", or there would be no way to them.
- WL-7 (Kiva's picks 2026-12-29, mock-up https://claude.ai/artifact/DMNi2qzTWGxycS33WNs23u): Applies beside Doesn't
  apply on every card, each asking why in one line that can be skipped (LessonWhy.svelte). The answer is kept at the
  press; a second file adds the reason. A card that applies stays, ticked, until its row is fixed; Resolve shows only
  then, so resolving a note by hand is two presses (Kiva saw that on the card). A card set aside stays in the list
  while its line is open (`withAsked`), then goes, and the Undo toast is offered: after the reason is written, or Undo
  would leave that file behind.
- A reason typed and not saved is kept when another card is answered, the list folds or the panel closes (`done`).
  Answers, reasons and Undo run one at a time (`inTurn`): on a slow drive an Undo would else miss a file on its way.

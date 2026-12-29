# `src/lib/notelearn.ts`

What an assistant's notes teach (WL-5, Kiva's picks and Go 2026-12-28, "they need to be able to be learned from just
like comments"; mock-up https://claude.ai/artifact/32D35Rr7dDLETnUhEwjnzx): `judge` says how each note stands (open,
resolved, its swap used), `threadOf` makes a note the comment it is like, and `learntIn` reads what a script's notes
taught, for the pre-screen and the next copied text.

- **Used by:** `lib/pastlessons.svelte.ts`, `screens/Comments.svelte`, `screens/PastLessons.svelte`.
  **Tests:** `tests/unit/notelearn.test.ts`, `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- What teaches is what teaches on a comment (Kiva's pick): a note saved as a lesson, and a swap used, which counts as
  an accepted suggestion (`pastFrom`). A note only resolved teaches nothing.
- A note whose words were edited away is resolved by that alone, with no file: typed back, it is open again. Only a used swap
  is written down, so other scripts can learn it: after 6 s, or before its answer is replaced or discarded (`keepUsed`),
  and never over an older save (`older`). It names whoever's computer saw it, so no name is shown or put on a lesson.
- A lesson saved from an open note gets "How it ended" only from a decision on file (`end`): the words may be missing
  only from the older save or the branch shown, and the page is filled in once, for everyone.
- A used swap whose old words are in the row again (typed back, or another branch, whose rows differ) shows as open there;
  its file stays, since the branch that used it still does.
- A swap counts only once the flagged words are gone: one that adds to them ("pump" to "hand pump") or changes only
  capitals can't be told from a row left as it was, so it teaches nothing (found in review: Resolve on an unchanged
  row taught a rejected swap).
- The swap is looked for as whole words (`hasWhole`). One that was in the row all along counts as used when the flagged
  words go: nothing kept says how the row read before.
- "Doesn't apply" reaches every script (Kiva's pick), the newest 30 from the others (lib/pastlessons.svelte.ts
  `ELSEWHERE`), only for an assistant's notes: a lesson that didn't fit one row elsewhere stays in its own script.
- The id of a lesson saved from a note is the note's: set aside on another row, it is that lesson and not the note.
- Discard teaches nothing: the notes' files stay, and what was decided on them before still counts.
- WL-7: what was said to apply teaches too (`applied`), with its reason; one resolved since (`done`) isn't copied as
  still to flag in its own script, nor is a match whose words are gone or a whole-row note of an older answer. An answer
  is about one note: a new pasted answer's notes have new ids, so the same flag raised again is answered again. From other scripts, one of the app's own matches goes along only with a reason.

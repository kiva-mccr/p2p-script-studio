# `src/lib/screening.ts`

An assistant's pasted answer (WL-2f, lib/assist.md) kept in the script's `.studio/screening/`, one file per answer
(docs/studio-folder.md), so everyone who opens the script sees the same flags.

- **Used by:** `screens/Assistant.svelte` (adds, and removes on Undo), `lib/pastlessons.svelte.ts` (reads the newest, discards it).
  **Tests:** `tests/unit/assist.test.ts`, `tests/unit/studiofolder.test.ts` (the file's bytes), `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Only the newest file is shown: a new answer takes the place of the one before, and nothing merges two answers.
- A flag's id is its file's name and its place in it. "Doesn't apply" keys on that id (lib/prescreenhides.md), so a
  flag set aside stays aside and a new answer's flags start fresh.
- A file whose notes aren't all plain strings isn't read at all (`whole`).
- The newest file that can be read is shown: one half-written or not yet brought in hides nothing before it.
  A file with a swap over the limit (put there by hand) isn't read either: the limit holds on the way in and out.
- Discard (WL-4) deletes nothing: it writes an answer with no notes, so the one before the newest doesn't come back.
  Its name is the discarded answer's with one more id, not the clock's (`discardScreening`): a computer whose clock runs
  behind still discards it, and an answer pasted since on another computer, not seen here yet, stays.
- "Newest" goes by the writer's clock in the file's name: an answer pasted on a computer whose clock runs behind
  another answer's won't show (docs/known-gaps.md).
- `notesOf` (WL-5) finds notes by their ids in any answer, older ones too: that is why no answer is ever deleted but by
  its own Undo (lib/notelearn.md reads what was set aside from them).

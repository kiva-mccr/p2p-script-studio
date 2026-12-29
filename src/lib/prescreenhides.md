# `src/lib/prescreenhides.ts`

What was decided about a pre-screen card. "Doesn't apply" on a match (WL-2a): the lesson is set aside for that row, for everyone who opens the
script. One file per match set aside in the script's `.studio/prescreen/` (docs/studio-folder.md).

- **Used by:** `lib/pastlessons.svelte.ts`, `lib/notelearn.ts`. **Tests:** `tests/unit/prescreen.test.ts`, `tests/unit/studiofolder.test.ts`,
  `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Undo removes every file that says the same about that match (`removeHide`; an earlier swap used stays, WL-5): two computers, or two presses, may each have written
  one, and one left behind would hide it again for everyone at the next read. Nothing else takes one out. A row deleted leaves its files behind,
  harmlessly: they name a row no longer there.
- The file names the comment the lesson came from, not the lesson's page: renaming the page keeps it set aside.
- WL-2f: `lesson` is also an assistant's flag's id (lib/screening.md), set aside the same way.
- WL-5: `how` says an assistant's note was `resolved`, or resolved by its swap being `used`; without it, "Doesn't apply",
  as every file before. `readHides` gives the newest decision about each card. An app from before WL-5 reads any of
  them as set aside, which hides the card too.
- WL-7: `how: "applies"` says the lesson or note applies, and `why` is the reason given with it or with Doesn't apply.
  The card stays, so it never hides anything: whoever reads "is it set aside" must leave `applies` out. A note resolved
  later still applied: `readHides` hands that on as `applied`, or the newest file alone would lose it from the counts
  and the copies. `title` and `words` are kept for the app's own matches only, so other scripts' copies can say them.
- The reason's file is dated 1 ms after its answer's, not when it was typed: a colleague's Resolve in between still
  counts. The same answer given again without a reason keeps the earlier reason.
- An app from before WL-7, still open, hides a card said to apply until it is loaded again.

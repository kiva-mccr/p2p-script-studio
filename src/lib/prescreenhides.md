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

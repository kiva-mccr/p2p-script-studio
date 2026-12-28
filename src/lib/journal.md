# `src/lib/journal.ts`

What was changed on this computer while the drive was down (LF-2b): `scripts/<team folder>/.edits/<script>.json`, one
list per script. It is what lib/sendback.ts sends when the drive is back.

- **Used by:** `lib/awayfolder.ts` (writes it), `lib/sendback.ts`, `lib/mirror.ts` (leaves such a script alone).
  **Tests:** `tests/unit/awayfolder.test.ts`.

## Rules and pitfalls

- A change is noted before it is written: cut short between the two, an edit is sent that isn't there, never the other
  way round.
- `base` is the text everyone had before the first edit here, and never moves on: it tells this person's changes from a
  teammate's when both are combined.
- A list that is there but can't be read throws, so its edits are never taken for none.
- Apart from `.kept`: pruning there goes by the names in the folder.

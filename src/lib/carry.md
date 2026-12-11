# `src/lib/carry.ts`

What carrying does to the script (AR-7c): `Carry` keeps a list in step while one of its things is carried (a row
among Write's blocks), and `takenOff` / `usedToo` give a row's Files lines after a file is put down outside the rows
or on another row. The screen side is `screens/Lift.svelte`.

- **Used by:** `screens/Write.svelte`. **Tests:** `tests/unit/carry.test.ts`, `tests/e2e/lift.spec.ts`.

## Rules and pitfalls

- `Carry` never keeps a copy of the list. Esc moves the carried thing back to the place it started from, found by
  its name in the list as it is now: the script can be replaced under a carry (another person's change folded in),
  and putting an old copy back would undo their edit (fresh-eyes review, 2026-12-11).
- `end` says true whenever the list was touched, even when the thing ends where it began or the carry was called
  off: typing just before lifting leaves a save pending, which can write the half-carried order, so the script is
  told again and the file ends right.
- `begin` forgets a carry that never ended (its thing went away under it).
- `takenOff` removes one line by its place, never every line with the same text: a row can hold the same words twice.
- ` (timeline)` comes off through `setFileOption`, never a regex (rules/script-format.md).

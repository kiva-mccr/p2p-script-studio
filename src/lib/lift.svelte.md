# `src/lib/lift.svelte.ts`

What carrying needs outside the screen that does it (AR-7c): the file being carried and the row it is over (`lift`),
so every row's Images & files can show that it would take it; how long a hold is (`HOLD`, `SLACK`); and where a
carried thing lands in its list (`moved`); `slot`, the gap a file carried over its own row would land in, and
`slotTo`, the index that gap means (null when the file would stay where it is). Lift clears `slot` after `onEnd`.
`loadLib` fetches the carrying library once (AR-7e, lib/carrylib.md); `giveHands`/`handsOf` hand a Lift's
`Carrier` (the library and its manager, null until fetched) to the things inside it.

- **Used by:** `screens/Lift.svelte`, `lib/carry.ts`, `screens/FilesCell.svelte`, `screens/SortBlock.svelte`, and
  the Carrier type in the screens that make things to carry. **Tests:**
  `tests/unit/lift.test.ts`, `tests/e2e/lift.spec.ts`.

## Rules and pitfalls

- `lift` is one for the whole app, and only a real file (`type: 'file'`) is put in it: the made-up one in Settings ›
  Helpers' picture (`type: 'clip'`) would light every row of the script behind the window.
- `moved` gives a new list and leaves the old one alone: Write keeps the old one to go back to on Esc.
- 450 ms and 6 px are the mock-up's (the user tried them there). Shorter, and a slow click lifts a row.

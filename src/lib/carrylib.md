# `src/lib/carrylib.ts`

The carrying library in one file (AR-7e): dnd-kit's classes that Lift and the things inside it use (`@dnd-kit/dom`,
its sortable, `@dnd-kit/collision`, and `effect` from `@dnd-kit/state`). It is its own file of the built site (about
35 kB zipped) so the website's start never waits on it.

- **Used by:** `lib/lift.svelte.ts` (`loadLib`, the only import, and a dynamic one), then `screens/Lift.svelte`,
  `SortBlock.svelte`, `FilesCell.svelte`, `SideDock.svelte`, `Planning.svelte`, `PictureLine.svelte`,
  `GripPicture.svelte` through the `Carrier` Lift hands them. **Tests:** `tests/e2e/lift.spec.ts` (the library comes
  after the start; a failed fetch; a press made before it).

## Rules and pitfalls

- Never import `@dnd-kit/*` other than here, except `import type`: one plain import elsewhere puts the whole library
  back in the start (rules.test.ts holds it).
- A new class from the library is added to the exports here and reached as `carrier.lib.Name`.

# `src/lib/deletes.ts`

Deletes in a row of them (Write's deletes, pastes, section changes, Replace all), each undone in turn from the Undo
toast (the user, 2026-12-04). Split out of the Editor in CU-2; the Editor makes one `Deletes` and hands Write's
`onDeleted` to `deleted`.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/unit/deletes.test.ts`, the Undo tests in `tests/e2e/editor.spec.ts`.

## Rules and pitfalls

- Each delete keeps its Ctrl+Z step (`Steps.top`) as a mark, read in a microtask: Write notes the step (onChange)
  just after telling the Editor. A delete with no step of its own (it changed nothing) has nothing to undo.
- One list with Ctrl+Z (the undo tidy, 2026-12-09): no copy of the blocks is kept. While the mark is the newest step,
  Undo is Ctrl+Z (Ctrl+Y brings it again) and the delete before it is offered next, if that one is now the newest.
  Otherwise Undo takes that one step back where it is (`Steps.takeBack`: folded backwards, so later changes and
  others' saves stay; a clash says it can't be undone, as Ctrl+Z does) and the run ends. Before, it put back a copy of
  every block, losing anything done since.
- Every delete is saved at once, so a deleted row's comments are resolved (RV-24) as it goes, and reopened by Undo.
- The run keeps at most 300 deletes.

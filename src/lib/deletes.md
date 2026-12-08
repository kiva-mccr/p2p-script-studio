# `src/lib/deletes.ts`

Deletes in a row of them (Write's deletes, pastes, section changes, Replace all), each undone in turn from the Undo
toast (the user, 2026-12-04). Split out of the Editor in CU-2; the Editor makes one `Deletes` and hands Write's
`onDeleted` to `deleted`.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/unit/deletes.test.ts`, `tests/e2e/undo.spec.ts`.

## Rules and pitfalls

- Each delete keeps its Ctrl+Z step (`Steps.top`) as a mark, read in a microtask: Write notes the step (onChange)
  just after telling the Editor. A delete with no step of its own has no mark and falls back to `restore`.
- Undo takes the step back only while that mark is still the newest step; then it offers the delete before it, if
  that one is now the newest step. Anything done between ends the run, and Undo puts the blocks back as they were.
- Every delete is saved at once, so a deleted row's comments are resolved (RV-24) as it goes, and reopened by Undo.
- The run keeps at most 300 deletes.

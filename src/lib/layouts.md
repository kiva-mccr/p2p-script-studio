# `src/lib/layouts.ts`

Collage layouts saved by someone, for everyone in the shared folder (clip unification step 3, Kiva 2026-12-16:
"+ Save layout"; a delete is easy, a small × or right-click, and Undo brings it back). `.studio/layouts/` at the top of
the picked folder, one file per save or delete (docs/studio-folder.md).

- **Used by:** `screens/TimelinePanel.svelte`. **Tests:** `tests/unit/layouts.test.ts`, `tests/e2e/collage.spec.ts`.

## Rules and pitfalls

- Files are written once (the folder's one rule): a delete is a new file with `removed`, and Undo another with the
  same `id`. The newest by `when` counts, as for people.
- The file is anyone's to edit: a cell outside 0 to 100 %, under 5 % wide, or a layout of fewer than two places is
  skipped whole.
- A layout belongs to its count of places: the panel offers only those with as many cells as the collage has places.
- Renaming one is not built yet (not decided).

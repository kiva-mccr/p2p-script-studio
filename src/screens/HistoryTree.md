# `src/screens/HistoryTree.svelte`

The timeline at the top of History (HI-4a): the newest 40 versions drawn as lines, by `lib/tree.ts`. A click on a
dot or pill picks that version, exactly as a click in the list does; the picked one has the yellow ring, and the
newest save carries "committed" when another is picked. Read-only: joining and splitting are HI-4b and HI-4c.

- **Used by:** `screens/History.svelte`. **Tests:** `tests/e2e/history.spec.ts` (the two HI-4a tests),
  `cover.spec.ts` and `glide.spec.ts` (their History steps).

## Rules and pitfalls

- `versions` come newest first, as History holds them; the tree wants oldest first. `at(k)` turns a dot's place into
  History's index: use it for anything passed back.
- A dot's label is the rows its version changed against the save it was made from (`touched`, lib/history.ts), so
  each version's text is parsed once and kept (`read`): versions are never rewritten.
- A dot's `aria-label` starts "Version: " so no test looking for the History or Write button by name finds a dot.
- The person on a line saved apart is in `data-hide` (Cover); "reviewed" and "closed" are the app's own words.
- The dot's colour is `--dot`, not `--line`: that is the app's border colour.
- The width is measured on the scrolling box, inside its border; measured outside, the drawing was 2 px too wide and
  a scroll bar showed.

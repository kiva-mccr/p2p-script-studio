# `src/screens/Prune.svelte`

"Not used in any row" at the bottom of the Assets tab (AS-3): the files in assets/ that no row names, all ticked,
with a thumbnail, when a version last named them and their size; the broom button moves the ticked ones to
removed/ and offers Undo (lib/prune.md).

- **Used by:** `screens/Assets.svelte`. **Tests:** `tests/e2e/prune.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- The folder is listed again only when the set of files the rows name changes (or after a move or its Undo), not on
  every key typed. History is read only when something is listed.
- File names are in `data-hide` (Feedback's Cover); the dates and sizes are not the script's words.
- Shown in both orders of the tab, below the list. When every file is used, only a line saying how many files
  removed/ holds (none when it is empty); the browser can't open Explorer, so it says what to do there.
- Marked `data-tour="assets-unused"`: the Assets tour points at it (the example has one unused photo).

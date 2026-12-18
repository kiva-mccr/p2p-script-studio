# `src/lib/focusnow.ts`

`{@attach focusNow}` on a box that should take the cursor when it appears: the new script's name, a lesson's line,
Credits' Find, a quick-add link.

- **Used by:** `screens/List.svelte`, `screens/LessonSave.svelte`, `screens/Credits.svelte`, `screens/QuickAdd.svelte`.
  **Tests:** `tests/e2e/list.spec.ts`, `tests/e2e/lessons.spec.ts`, `tests/e2e/credits.spec.ts`.

## Rules and pitfalls

- Svelte 5's `autofocus` focuses the box only if the page's focus is on `<body>`. A box opened by a button that stays
  on the page (New script, a window from a menu) never got the cursor: typing went nowhere (site crawl, 2026-12-18).
  `autofocus` still works where the opening button is replaced by the box (a chip's rename), so those are unchanged.

# `src/lib/focusnow.ts`

`{@attach focusNow}` on a box that should take the cursor when it appears: the new script's name, a lesson's line,
Credits' Find, a quick-add link, and since KP-83 every other box that used `autofocus`: a file chip's rename and
add box, a collage layout's name, Who finds or films it, a subtitle line, a suggestion being edited.

- **Used by:** `screens/List.svelte`, `screens/LessonSave.svelte`, `screens/Credits.svelte`, `screens/QuickAdd.svelte`,
  `screens/FilesCell.svelte`, `screens/CollagePlaces.svelte`, `screens/Finders.svelte`, `screens/Subtitles.svelte`,
  `screens/CommentCard.svelte`.
  **Tests:** `tests/e2e/list.spec.ts`, `tests/e2e/lessons.spec.ts`, `tests/e2e/credits.spec.ts`,
  `tests/e2e/focusnow.spec.ts`; `tests/unit/rules.test.ts` refuses a new `autofocus`.

## Rules and pitfalls

- Svelte 5's `autofocus` focuses the box only if the page's focus is on `<body>`. A box opened by a button that stays
  on the page (New script, a window from a menu) never got the cursor: typing went nowhere (site crawl, 2026-12-18).
  `autofocus` worked where the opening button was replaced by the box, but not where it stays (KP-83): none is left,
  and a rules test keeps it so. MarkdownBox's own `autofocus` prop focuses its editor itself and is fine.

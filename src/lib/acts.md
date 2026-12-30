# `src/lib/acts.ts`

What a thing can do (AR-7b, the user's pick 1C): an object lists its actions once (`Act`: a name, its key, what it
does, `danger` for red), with `{@attach acts(() => [...])}` on its element. A right-click shows the list of the
nearest thing under the pointer that has one (`actsAt`, drawn by `screens/ActMenu.svelte`). `thingAt` gives that
thing and its list wherever the pointer is on it, text boxes included: the ⋯ helper (HP-1) is put on it.

- **Used by:** `screens/ActMenu.svelte`; lists in `WriteRow.svelte` and `ReviewRow.svelte` (a row), `FilesCell.svelte` (a file),
  `TimelineTracks.svelte` (a block), `CommentCard.svelte` (a comment), `SharedFiles.svelte` / `FileList.svelte` (a file in
  Reuse a file), `Assets.svelte` (a file in the Assets tab). **Tests:** `tests/unit/acts.test.ts`,
  `tests/e2e/menus.spec.ts`.

## Rules and pitfalls

- An action in a list calls the same function its button does, never a copy of what the button does: the menu and
  the button can't then drift apart. A key shown is read from `shortcuts.key(...)`, so a changed key shows changed.
- The list is made when the menu opens (a function), so it says what the thing can do now ("Clear the flag" on a
  flagged row). Leave an action out with `cond && { … }`; `tidy` drops it and any line left dangling.
- A text box keeps the browser's menu (copy, paste): `actsAt` gives null inside `input`, `textarea`, `select`
  and `[contenteditable]`. Shift+right-click gives the browser's menu anywhere (ActMenu).
- The walk up stops at a window (`dialog`, `role="dialog"`): the clip editor is drawn inside its file's tile, and
  a right-click in it showed the file's menu, Remove and all (the fresh-eyes review, 2026-12-11).
- `onWord` (KP-124): a box with our spell check takes a right-click on a word it underlined; ActMenu asks it before
  showing the text actions alone.
- The nearest thing wins: a file inside a row shows the file's list, not the row's.
- Something locked or read-only leaves its changing actions out, as it hides their buttons.

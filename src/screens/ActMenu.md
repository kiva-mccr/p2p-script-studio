# `src/screens/ActMenu.svelte`

The right-click menu (AR-7b, mock-up https://claude.ai/artifact/FhrfW7uojamXXDRND9j3pq, the user's pick 1C): one for
the whole app, in `App.svelte`. A right-click on a thing that lists its actions (lib/acts.md) shows them with their
keys; choosing one does what its button does.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/menus.spec.ts`.

## Rules and pitfalls

- Bits UI's `DropdownMenu` (MIT, pinned, the user's pick over Zag.js and a menu of our own): the arrow keys, a first
  letter, Enter, focus and staying on screen are the library's. It has no button of its own: it opens at the pointer
  through `customAnchor` (a box with no size). Bits UI's ContextMenu wants to wrap each thing; one listener doesn't.
- `App.svelte` loads it with `import()` after the page is up: Bits UI's menu is about 106 kB (32 kB zipped), a tenth
  of the app's own code (measured 2026-12-11), and nobody right-clicks in the first second. Until it has loaded a
  right-click gives the browser's menu.
- Shift+right-click, a text box, and anywhere nothing has a list: the browser's own menu, untouched.
- Esc is taken by a capture layer of `keys` while it is open, so the Settings window or the screen under it stays.
- Right-click on another thing while open: it closes, then opens there (the anchor is read when it opens).
- It is drawn at the end of `<body>`: its styles are `:global`. Feedback's picking holds right-clicks back before
  this hears them.

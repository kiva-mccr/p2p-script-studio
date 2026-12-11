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
- Esc is taken by a capture layer of `keys` while it is open, and the layer stops the key itself: without that the
  bubble layers heard it too, and Esc on the menu paused the player or threw away a take being recorded (the
  fresh-eyes review, 2026-12-11).
- While it is open Bits UI's scroll lock puts `pointer-events: none` on `<body>`, so a right-click on a second
  thing landed on `<html>`, found no list and showed the browser's menu over ours: `menu` lifts that for one
  `elementFromPoint` to find what is under the pointer, then closes and opens there. The lock stays on
  (`preventScroll={false}` was tried: focusing the menu then scrolled the page).
- An action runs after the menu has closed and the focus is on nothing (`choose`): a box it opens with `autofocus`
  (a link's rename, a comment's edit) then takes the keyboard; left to the library, the focus ended on `<body>`.
- Words selected under the pointer get the browser's menu, for Copy.
- It is drawn at the end of `<body>`: its styles are in `src/menu.css`, shared with the speaker list (SpeakerList.md). Feedback's picking holds right-clicks back before
  this hears them.

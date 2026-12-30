# `src/screens/ActMenu.svelte`

The right-click menu (AR-7b, mock-up https://claude.ai/artifact/FhrfW7uojamXXDRND9j3pq, the user's pick 1C): one for
the whole app, in `App.svelte`. A right-click on a thing that lists its actions (lib/acts.md) shows them with their
keys; choosing one does what its button does.

It also draws the ⋯ helper (HP-1, `dots`, mock-up https://claude.ai/artifact/MhkcGstbeqCUbZvrvqb5Hq): one small
button for the whole app, put in the top right corner of the nearest thing under the pointer that lists actions; a
click opens that thing's menu. With the helper on the menu ends "Shift+right-click: the browser's menu".

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/menus.spec.ts`, `tests/e2e/settings.spec.ts` (the ⋯ pictures).
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- The ⋯ button is `data-over-windows` (IM-4, lib/behind.md): it lives in App, behind any window, and must stay live
  over one.
- A menu shown counts as a use of the `dots` helper's gesture for Learning mode (HP-6), except inside `[data-dots]`
  (a picture in Settings).
- Bits UI's `DropdownMenu` (MIT, pinned, the user's pick over Zag.js and a menu of our own): the arrow keys, a first
  letter, Enter, focus and staying on screen are the library's. It has no button of its own: it opens at the pointer
  through `customAnchor` (a box with no size). Bits UI's ContextMenu wants to wrap each thing; one listener doesn't.
- `App.svelte` loads it with `import()` after the page is up: Bits UI's menu is about 106 kB (32 kB zipped), a tenth
  of the app's own code (measured 2026-12-11), and nobody right-clicks in the first second. Until it has loaded a
  right-click gives the browser's menu.
- Shift+right-click: the browser's own menu, untouched. Nothing else ever gets it (UX-19, issue #847, Kiva's pick
  "Never", 2026-12-17): anywhere nothing has a list, no menu at all.
- A text box (input, textarea, contenteditable, so CodeMirror too) gets `textActs` (lib/textacts.md): Cut and Copy when something is
  picked, Paste and Select all when it can be typed in. Each puts the focus and the selection back first (the menu took
  them, and `choose` blurs), then `document.execCommand` (cut, copy, selectAll, insertText): insertText keeps the box's
  own Undo and input events. Paste reads `navigator.clipboard.readText()`: Chrome and Edge ask leave the first time
  (Ctrl+V never asks); refused, nothing happens. The row's own actions stay on its number and ⋯: with them under the
  text ones the menu was so tall it flipped above the window's top (Bits UI shifts only sideways).
- One small menu at a time (lib/menus.md, KP-124): `menu` closes whatever is open before it opens. A box with our spell
  check (`onWord`, lib/acts.ts) is asked first: on a word it underlined, it opens its card with the text actions.
- Esc is taken by a capture layer of `keys` while it is open (`menuOpen`), and the layer stops the key itself: without that the
  bubble layers heard it too, and Esc on the menu paused the player or threw away a take being recorded (the
  fresh-eyes review, 2026-12-11).
- While it is open Bits UI's scroll lock puts `pointer-events: none` on `<body>`, so a right-click on a second
  thing landed on `<html>`, found no list and showed the browser's menu over ours: `menu` lifts that for one
  `elementFromPoint` to find what is under the pointer, then closes and opens there. The lock stays on
  (`preventScroll={false}` was tried: focusing the menu then scrolled the page).
- An action runs after the menu has closed and the focus is on nothing (`choose`): a box it opens with `autofocus`
  (a link's rename, a comment's edit) then takes the keyboard; left to the library, the focus ended on `<body>`.
- Words selected under the pointer (not in a box) get our Copy alone (UX-19).
- It is drawn at the end of `<body>`: its styles are in `src/menu.css`, shared with the speaker list (SpeakerList.md). Feedback's picking holds right-clicks back before
  this hears them.
- The ⋯ is one button at the end of `<body>`, never a button inside each thing: a timeline block is itself a
  `<button>`, a row is drawn only near the screen, and a new thing with a list gets its ⋯ with no code of its own.
  It follows `pointerover` (`thingAt`, which unlike a right-click counts a text box as part of its row, so the
  row's ⋯ stays while the pointer is on its words), and is not in the Tab order: the keyboard has the menu key.
- A thing under 40 px high (a file's line) has its ⋯ just past its right end, two pixels over it so the pointer
  never crosses a gap: the line has its own buttons (Remove) where a corner ⋯ would sit.
- A scroll moves things under a still pointer, and Playwright's `hover` scrolls first and the scroll event comes
  after the pointer's: on a scroll the ⋯ is put again from what is under the last pointer place, on the next frame.
  Just hiding it on a scroll lost it on every hover that scrolled.
- Its press is held back (`preventDefault` on pointerdown) so the box being typed in keeps its cursor until an
  action runs. It sits over a window (z 20) and under the tour's dimming (z 30); under the top bar it is not shown.
- Settings' two pictures carry `data-dots` (DotsPicture.md): `signed` reads that before the switch.
- Meet the helpers (HP-9) holds the ⋯ on a thing while its card shows (`meet.dots`, lib/help.svelte.ts): the
  pointer is on the tour's own layer then, so `pointerover` is not followed, and a scroll puts the ⋯ on that thing
  again. It goes when the tour lets go.

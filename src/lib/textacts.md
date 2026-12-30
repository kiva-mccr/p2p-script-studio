# `src/lib/textacts.ts`

Cut, Copy, Paste and Select all for a text box, or Copy for words picked on the page (UX-19): the right-click menu's
list there, and the lines under the fixes when the right-click is on a misspelled word (KP-124).

- **Used by:** `screens/ActMenu.svelte`. **Tests:** `tests/e2e/menus.spec.ts`, `tests/e2e/spell.spec.ts`.

## Rules and pitfalls

- Make the list with the box focused and no menu open: it keeps the selection as it is then, and puts it back before
  each action runs (the menu took it).
- `document.execCommand` (cut, copy, selectAll, insertText): insertText keeps the box's own Undo and input events. Paste
  reads `navigator.clipboard.readText()`: Chrome and Edge ask leave the first time; refused, nothing happens.

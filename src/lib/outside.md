# `src/lib/outside.ts`

`outside(close, ...also)`: an attachment that closes a menu when a press lands outside its box (CR-8 part 4; five
copies before). `also` names other boxes that count as inside, for a menu drawn apart from its button.

- **Used by:** `screens/Header.svelte` (each of its menus), `HelpMenu.svelte`, `Presence.svelte`, `ClipBar.svelte`,
  `TimelineView.svelte`. **Tests:** their specs (`editor.spec.ts`, `timeline.spec.ts`, `tour.spec.ts`).

## Rules and pitfalls

- It listens for `pointerdown` on the window while the box is on the page, and calls `close` even when the menu is
  already shut: a `close` that only sets `open = false` makes that harmless. Header's closes only its own menu
  (`menu === which`).
- Esc stays each menu's own (some leave Esc to a text box inside).
- No library: a dozen lines; the click-outside packages for Svelte are actions for Svelte 4.

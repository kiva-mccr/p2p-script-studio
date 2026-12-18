# `src/lib/tabgrid.ts`

Arrow keys across a grid of tiles (AS-16b): `{@attach tabGrid}` makes the element a Tabster Mover (Microsoft, MIT,
picked after a check of the libraries: Kiva, 2026-12-13, "make sure we are using libraries"). ← → go to the tile
before or after, on to the next row; ↑ ↓ to the tile drawn above or below; Tab leaves the grid and comes back to the
tile last on.

`{@attach tabMenu(focus)}` does the same for a `role="menu"` box (KP-82): ↑ ↓ from item to item, round at the ends;
the first item takes the focus as it opens unless `focus` is false (the tour showing ?'s menu).

- **Used by:** `screens/SharedFiles.svelte`; `tabMenu` by `screens/Header.svelte` (⋯) and `screens/HelpMenu.svelte` (?).
  **Tests:** `tests/e2e/shared.spec.ts` (the keyboard test), `tests/e2e/menus.spec.ts` (KP-82).

## Rules and pitfalls

- Tabster acts only inside a marked root: the grid is its own root and its Mover (one attribute). Without the root it
  sat there and did nothing.
- Fetched the first time a grid is shown (about 16 KB gzipped), made once for the page. Tabster starts its key
  listener on a 0 ms timer after `createTabster`, so the attribute is set only after that timer: a test that pressed
  → the moment the window showed beat it.
- A focusable that is not a stop (the tile's See it big icon) says so with `data-tabster='{"focusable":{"excludeFromMover":true}}'`.
- Not roving-tabindex (checked first): a fixed column count, a last row it can't reach, and a debug `console.log`
  left in its published file.
- Tabster's listeners are on the window, outside lib/keys.ts; it only moves the focus, never acts on a key of ours.

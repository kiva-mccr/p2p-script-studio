# `src/screens/AddMenu.svelte`

An outlined accent button with its icon that opens a small menu: a grey line saying what it does, then each way with
its icon (AS-18). Kiva, 2026-12-14: "I adore the add dropdown style, we should use it more elsewhere": it is its own
part so other places can use it (an idea on ROADMAP.md, not built).

- **Used by:** `screens/QuickAdd.svelte`, `screens/InsetAdd.svelte` (`small`), `screens/FilesCell.svelte` (a row's Add, `align="start"`, AS-19), `screens/WikiPage.svelte` (Add by the page title, WK-2), `screens/UseAs.svelte` (`small`, AS-31a), `screens/PictureAdd.svelte` (the timeline panel's Add, #846). **Tests:** `tests/e2e/quickadd.spec.ts`, `tests/e2e/inset.spec.ts`, `tests/e2e/editor.spec.ts`, `tests/e2e/wiki.spec.ts`.
- `plain`: only the icon in a grey outline, for a menu of more than adding (the wiki page's ⋯, WK-2), with `label`
  kept for its name.
- **Tour:** none.

## Rules and pitfalls

- Bits UI's `DropdownMenu`, styled by src/menu.css (`act-menu`, `act-head`, `act`) as the right-click menu, so the
  two look alike. A way runs after the menu has closed (`tick`), so a box it opens or the file picker gets the focus.
- `open` can be bound (InsetAdd's `busy`).
- Esc closes only the menu, through a `keys` layer while it is open (lib/keys.md).
- The button's name for a screen reader is the label and what it is for (`what`): "Add Drone shot (to find)".
- Its actions are also in the item's right-click list (lib/acts.md): the menu is the button's, not a second list.
- A way's `of` (AS-31a): the file it is for, shown before its name inside `data-hide` (Feedback's pictures). Ways are keyed by place in the list, so two with one name never clash.

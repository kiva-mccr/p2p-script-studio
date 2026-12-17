# `src/screens/IconButton.svelte`

A button that is an icon with a tooltip (AS-17, Kiva's pick 2026-12-13, mock-up
https://claude.ai/artifact/UeyNW1pL1jxPbmq8Pax9go): the icon is one of Lucide's (`@lucide/svelte`, ISC, imported one
by one: `@lucide/svelte/icons/x`; its line weight, 2.5, is set once for the app in App.svelte, UI-7), the tooltip is Bits UI's `Tooltip` (MIT, already in for the menus). `label` is
the button's name (its `aria-label`) and the tooltip's words; `keyName` adds its key ("See it big · Space").

- **Used by:** `screens/SharedFiles.svelte`, `LookBig.svelte`, `PictureLine.svelte`. **Tests:** `tests/e2e/shared.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The tooltip is drawn at the end of `<body>` (a portal), so its look and the button's base look are in `src/tip.css`,
  not a scoped style; a screen styles its own button through `:global(.its-class)`.
- Tests find the button by its name (`getByRole('button', { name })`), never by the icon.
- Import an icon by its own file, never from the package's index: the index lists every icon.

# `src/screens/SpellMenu.svelte`

The card a click on an underlined word opens (SP-1, mock-up https://claude.ai/artifact/74PbNpdVP8Kv4vyXxaBN2F): a
grey line with the word, up to three fixes, then Ignore and Add to the script's words (only with a script open).

- **Used by:** `screens/TextField.svelte`, `screens/MarkdownBox.svelte`. **Tests:** `tests/e2e/spell.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Bits UI's `DropdownMenu` in the add menu's style (`menu.css`, screens/AddMenu.md), anchored under the word. It
  takes the keyboard while open, so TextField keeps its `focused` look (`fixing`) and puts the focus back after.
- It hands back what was picked once it has gone (`onDone`); the field does the change, so a fix is typed through
  the browser (`put`) and Ctrl+Z works as for typing.
- Esc closes only the card (a `keys` layer, lib/keys.md).
- Not a right-click menu: a text box keeps the browser's own right-click menu (lib/acts.md).

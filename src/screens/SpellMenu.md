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
- In a low window it scrolls (`max-height` with `border-box`: without that its padding ran off the window).
- Esc closes only the card, and a right-click elsewhere closes it (lib/menus.md); that waits for `onDone`, or the old
  card's answer closed the next one.
- A left-click opens it as it was; a right-click on an underlined word opens it with Paste and the rest under the fixes
  (`acts`, KP-124, Kiva's pick "Fixes and Paste together", mock-up https://claude.ai/artifact/8uxDWXsnAKiHGphJGw1enG).
  One of those runs after `onDone(null)`, when the box has the focus again.

# `src/lib/livetables.ts`

Tables in the wiki's live box as a grid you type into (LM-4, the user's pick 2026-12-23, mock-up
https://claude.ai/artifact/Q6fJp1tRUkmWnAD9Ye3gRc). The library is codemirror-markdown-tables (MIT, pinned 1.0.1):
it draws each GitHub table as a grid, a small CodeMirror in the cell being typed in, and writes the table back as
plain Markdown, its columns lined up. Tab and Enter move on (past the end adds a row); a row's or column's edge opens a
menu (sort, align, add, move, duplicate, clear, delete); borders add rows and columns. This file gives it the site's
tokens and keys.

- **Used by:** `screens/MarkdownBox.svelte` (`tables`, fetched with lib/livemd.ts, so never at start-up), only from
  `screens/WikiPage.svelte`. **Tests:** `tests/e2e/wikitables.spec.ts`, `untrusted.spec.ts` (a hostile table).

## Rules and pitfalls

- Cell words are untrusted (SE-3). The library draws a cell that isn't being typed in as an HTML string (Svelte's
  `{@html}`), each piece escaped by its own `&`, `<`, `>` escaper, inside elements only, with class names from the
  highlighter: checked by reading its dist at 1.0.1. A new version must be read again before the pin moves
  (search its dist for `innerHTML` and `{@html}`'s caller), and `untrusted.spec.ts`'s table test run.
- Its styles go through style-mod like the box's (lib/livemd.md's `adoptStyles`), so the page's policy holds: no
  `<style>` tag. Its theme is CSS variables set on `:root` while a box is open.
- The cell's highlighting is read from the box's own state, so `cellLook` goes on the box too: only marks the box
  already draws the same way (bold, italic, struck, code), or text outside tables would change.
- A click puts the cell's editor in a moment later: a test waits for its `.cm-content` to have the focus.
- Clicking into a table lines up its columns in the file (a change saved, one Ctrl+Z step); opening a page doesn't.
- The box's own min-heights (MarkdownBox, WikiPage, Planning) are for its outer `.cm-content` only (`.md > .cm-editor
  > .cm-scroller > .cm-content`): a bare `.cm-content` also stretched every cell's editor.
- Cells show `[[links]]`, equations and files as their Markdown, not drawn (the library's cell editor is plain).

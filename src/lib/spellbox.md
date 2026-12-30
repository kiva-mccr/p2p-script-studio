# `src/lib/spellbox.ts`

Our spell check in a Markdown box (SP-1b): Planning, comments, replies and the wiki (lib/livemd.ts, `onMiss`). The
same check (lib/spell.md, `blankMarkdown`) and the same card (screens/SpellMenu.svelte) as Write's boxes.

- **Used by:** `lib/livemd.ts`, `screens/MarkdownBox.svelte` (`forget`). **Tests:** `tests/e2e/spell.spec.ts`.

## Rules and pitfalls

- The marks are a `StateField`, mapped through typing: a word typed into loses its mark until the next check, so a
  mark never sits on the wrong letters. A check's answer is used only if the text hasn't changed since it was asked.
- Checked only while the box has the focus, and the marks go on blur, as in Write's boxes, except when the focus has
  gone to the card for one of them (`.spell-menu`).
- A click opens the card after 250 ms (a double-click still selects the word), only with nothing selected.
- A right-click on one opens the card at once with Paste and the rest under the fixes (KP-124, `onWord`, lib/acts.ts).
- A fix is one CodeMirror change (`input.spell`), so Ctrl+Z takes it back; it goes in only if the word is still there.
- Words added or ignored in another box are checked again at this box's next typing; `forget` takes them out of the
  box that asked at once.
- `spellcheck` is "false" only once ours has answered (`spell.ready`); a box without `onMiss` (read only) keeps the
  browser's own.

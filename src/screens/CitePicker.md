# `src/screens/CitePicker.svelte`

Cite (AP-8, board 1): one picker for the whole wiki, Sources then Wiki pages, searched as you type; Enter cites,
↑↓ choose, Esc closes; "+ New source" swaps in `SourceForm.svelte`.

- **Used by:** `TextField.svelte` (the toolbar's Cite), `FilesCell.svelte` (a picture's credit). **Tests:**
  `tests/e2e/citations.spec.ts`, `cover.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It takes the focus from the text box, so the field keeps where the tag goes (`citing` in TextField) rather than
  the selection, which a blur loses.
- Titles, people and page text are `data-hide` (Feedback's Cover, AP-65).

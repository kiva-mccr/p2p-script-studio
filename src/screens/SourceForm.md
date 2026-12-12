# `src/screens/SourceForm.svelte`

A new source (AP-8, board 2): title, author, publisher, link, date, an excerpt as words or a picture (picked or
pasted), and a note; Save and cite writes it to `wiki/sources/` and cites it.

- **Used by:** `CitePicker.svelte`. **Tests:** `tests/e2e/citations.spec.ts`, `cover.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Checks are shown in the page (`role="alert"`), never the browser's bubbles (`novalidate`): a title is needed; a
  link must start with http(s).
- Esc goes back to the picker's list, a second Esc closes the picker.

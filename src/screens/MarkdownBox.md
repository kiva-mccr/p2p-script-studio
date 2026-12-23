# `src/screens/MarkdownBox.svelte`

A box of live Markdown (LM-1, lib/livemd.md): formatted as it is typed, the marks showing only on the caret's lines.
`value` is bound both ways: typing changes it, and a new value from outside goes into the box (only the stretch that
differs, so the caret stays). `box` hands the CodeMirror view to the parent (the wiki's + Add a file, its headings).

- **Used by:** `WikiPage.svelte`, `Planning.svelte`, `CommentCard.svelte`, `ReviewComments.svelte`. **Tests:**
  `tests/e2e/wiki.spec.ts`, `planning.spec.ts`, `review.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- `tables` (the wiki only, LM-4): tables as a grid, lib/livetables.ts fetched beside lib/livemd.ts. The box's
  min-height is set on its outer `.cm-content` only (`.md > .cm-editor > .cm-scroller > .cm-content`), never a bare
  `.cm-content`, which every table cell's small editor also has.

- Our spell check (SP-1b, lib/spellbox.md): a click on an underlined word opens `SpellMenu.svelte` here; a fix goes in
  through the box, Ignore and Add take the word's marks out at once (`forget`). `scriptWords` false (the wiki) leaves
  Add out. A word Add couldn't write is said in a `Notice` under the box.
- CodeMirror is fetched in `onMount` (a chunk of its own, about 90 KB gzipped), so the box is empty for a moment the
  first time; a parent that needs the view waits for `box`, never reads it right after the text is set.
- `lines` sets its least height, as a textarea's rows; it has that height before CodeMirror comes, so nothing grows a
  moment after it shows (review.spec's reduced-motion test measures it).
- `autofocus` is read once, when the box is made; a box already there is focused through `box`.
- Its label is on the typed part (`aria-label` on `.cm-content`, `role="textbox"`): tests find it with `getByLabel`
  and use `fill`, never `toHaveValue` (it has no value; read its text or the file).
- `onpaste` (CM-7): lib/livemd.ts's `onPaste`; the plain words first, then the quote, two Ctrl+Z steps.

# `src/lib/wikitext.ts`

A wiki page's Markdown shown (AP-69): `pageChunks` (HTML pieces, and the files the page shows on lines of their own),
`inline` (the field marks of lib/format.ts plus `[[Page]]`, `[[Page#Heading]]`, `[[Page|words]]`),
`linksOf`, `embedsOf`, `searchText`, `withoutTitle`. Library: marked (MIT, SM-3) reads the blocks.
Titles, front matter and file lines are lib/wikilines.ts (re-exported here: `titleOf`, `swapFile`).

- **Used by:** `screens/Wiki.svelte`, `WikiPage.svelte` (an old version), `WikiSource.svelte` (a source's notes),
  `WikiFile.svelte`. **Tests:** `tests/unit/wikitext.test.ts`, `tests/unit/wikimarked.test.ts`.

## Rules and pitfalls

- Wiki files are untrusted (SE-3): marked only reads; `draw` writes every tag itself and every word goes through
  `inline` (so `toHtml`) or `esc`. Never hand marked's own renderer or parser a page: its HTML, link and image
  tokens would reach the page. A block `draw` doesn't know (HTML, a link definition) shows as words in a `<p>`.
- marked's inline marks are not used: words keep the field marks, the same as a script's cells (links only `http(s)`,
  toHtml's rule), and `a.page` with the page's name in `data-page`, which the Wiki follows itself.
- Table alignment is the `align` attribute: the page's policy refuses `style` (lib/csp.ts).
- Kept out of the start-up download (size-limit): lib/wiki.ts and lib/sources.svelte.ts import lib/wikilines.ts,
  never this file; marked comes with the wiki screens.
- A file on its own line splits the page before marked reads it (`filesOn`), so it ends a list, quote or paragraph
  above it even with no blank line (marked alone would carry it on as a list's lazy line).
- Headings drop one level (`#` becomes `h2`, `##` `h3`…), under the page title the Wiki shows;
  `withoutTitle` drops a first `# Title` that only repeats the page's name.
- Citation tags in a page (`[@key]`) show nothing (no `cite` label is given).
- A tight list item's words are marked's `text` blocks; a loose one's are paragraphs (`<li><p>`). A quote of one
  paragraph keeps its lines with `<br>`, no `<p>`, as before SM-3.
- Nesting deeper than `DEEP` (12 quote or list levels, or 48 spaces in) shows that part as plain lines: marked
  recurses, and 3 KB of `>` ran out of stack (fresh-eyes review). Tested in untrusted.test.ts.
- Text indented four spaces stays words (the `code` tokenizer is turned off for it): pasted notes are often indented,
  and the hand-made reader showed them as words. Only fenced ``` or ~~~ is code.
- A loose tick item's first paragraph still starts `[ ] ` in marked: `item` takes it off.


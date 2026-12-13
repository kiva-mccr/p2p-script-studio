# `src/lib/wikitext.ts`

A wiki page's Markdown shown (AP-69): `pageChunks` (HTML pieces, and the files the page shows on lines of their own),
`inline` (the field marks of lib/format.ts plus `[[Page]]`, `[[Page#Heading]]`, `[[Page|words]]`),
`linksOf`, `embedsOf`, `searchText`, `withoutTitle`, `bodyOf`.

- **Used by:** `screens/Wiki.svelte`, `WikiPage.svelte`, `WikiSource.svelte`, `WikiFile.svelte`.
  **Tests:** `tests/unit/wikitext.test.ts`.

## Rules and pitfalls

- Wiki files are untrusted (SE-3): every word goes through `toHtml` or `esc`; links are only `http(s)` (toHtml's
  rule) or `a.page` with the page's name in `data-page`, which the Wiki follows itself.
- A file is shown only from `![[name]]` or `![words](assets/name)` alone on a line, and only by a plain name (no
  path), so a page can't reach outside the wiki's folders.
- Headings drop one level (`#` becomes `h2`, `##` `h3`…), under the page title the Wiki shows;
  `withoutTitle` drops a first `# Title` that only repeats the page's name.
- Citation tags in a page (`[@key]`) show nothing (no `cite` label is given).
- `swapFile` (WK-1): a page's lines that show a file on their own (`![[old]]`, `![words](assets/old)`) show another;
  the same two patterns the page draws files from, so a name inside a sentence, front matter or code is left alone.
  A new name with a space is written `![[name]]`: `PICTURE` takes no space, and the line would show as text (found
  by the fresh-eyes review; the words in `![words]` are lost then).

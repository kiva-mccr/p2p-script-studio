# `src/lib/wiki.ts`

The wiki's files (AP-69, docs/wiki.md): pages (`listPages`, `readPage`, `writePage`, `badTitle`), major versions
(`saveVersion`, `listVersions`, `parseVersion`, `versionName`), the files pages show (`listAssets`, `wikiFile`,
`addWikiFile`) and every citation in the folder's scripts (`allCitations`, `citeTarget`, `pageOf`). Sources and
citations.json are `lib/sources.svelte.ts` (AP-8).

- **Used by:** `screens/Wiki.svelte`, `WikiPage.svelte`, `WikiFile.svelte`, `WikiSource.svelte`, `lib/shared.ts`,
  `screens/SharedFiles.svelte`. **Tests:** `tests/unit/wikitext.test.ts`, `tests/e2e/wiki.spec.ts`.

## Rules and pitfalls

- A page is edited like script.md: written over, never written once. Its major versions are in `.studio`-like
  write-once files (`wiki/.versions/<page path>/<when> <who>.md`), only when someone presses "Save as a major
  version" (the user: no History for every save). Bring back keeps the page as it was first, so nothing is lost.
- A page's path is its file's names (`wiki/style-guide.md` is "style-guide", a page in a folder "Guides/recording"),
  and its title is its first `# heading` (`titleOf` in lib/wikilines.ts), else the file's name. A title may have any
  character (AP-73): a new page's file is `newPageName`, a slug like a source's key, never one already there. Show a
  page through `shownPath` (folders + title), and match a typed link or key against its title as well as its path. `sources/`, `assets/` and anything starting with a dot are not pages.
- `wikiFile` takes a plain name only (no `/`, `\`, leading dot): `wiki/assets/<name>`, else `wiki/<name>`.
- `addWikiFile` never writes over: a name there already gets " 2". It doesn't `announce` (lib/news.md): the wiki is
  not a script.
- `allCitations` reads every script once (the wiki's list and a page's "Cited in" both use it); a script still
  syncing is skipped, never an error. Rows are numbered as Write numbers them (rows only, not section titles).
- Kept free of `.svelte.ts` imports so the unit tests can load it (`WIKI` is repeated here).
- `swapWikiFile` (WK-1, Replace by swapping) writes each page that shows the old file with the new name in its
  place. The old file is never removed or written over: a major version (`.versions/`) still names it. A page that
  can't be written is counted (`failed`) and the others still are; the page open in its own box is left to that box
  (`except`), whose one saver writes it, or two saves raced on the same page (the fresh-eyes review).

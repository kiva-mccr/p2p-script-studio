# `src/screens/Wiki.svelte`

The team's wiki (AP-69, mock-up https://claude.ai/artifact/U3HJuHU3DPxYkYLKzYmRrP): the list of pages and sources with
search, + New page and + New source, and a page or a source opened (`WikiPage`, `WikiSource`). The same screen is in
Write's side panel (a Wiki tab, `Planning.svelte`) and in `WikiWindow.svelte` from the script list.

- **Used by:** `Editor.svelte` (the side panel), `WikiWindow.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`, `cover.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Pages, sources (`loadCites`) and every citation in the scripts (`allCitations`) are read when it opens and again on
  going back to the list; a page's save reloads them.
- The pages show as soon as `listPages` is read (AR-10f); the sources' count and "No sources yet" wait for `loadCites`,
  and "cited in" for `allCitations`, started only once the pages show: begun together, its parsing of every script
  held the pages back (95 → 63 ms, 563 → 368 ms slowed 4×, beside the long script). A later read's citations win.
- Going back keeps the old counts until the new ones are read; empty `citing` on a page or source shows nothing.
- Lessons (`wiki/Lessons/`) are a group of their own under Pages (WL-3, screens/LessonList.md), not in the pages' count
  or list; `linkedFrom` still reads all of them.
- A `[[link]]` names a page by its path or its title, any case; a page that isn't there opens empty, and Edit makes it.
- Never in Review (the user): the Editor passes the Wiki tab only in Write.
- Titles, page text and people are `data-hide` (Feedback's Cover); the app's words aren't.

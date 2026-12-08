# `src/screens/Wiki.svelte`

The team's wiki (AP-69, mock-up https://claude.ai/artifact/U3HJuHU3DPxYkYLKzYmRrP): the list of pages and sources with
search, + New page and + New source, and a page or a source opened (`WikiPage`, `WikiSource`). The same screen is in
Write's side panel (a Wiki tab, `Planning.svelte`) and in `WikiWindow.svelte` from the script list.

- **Used by:** `Editor.svelte` (the side panel), `WikiWindow.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`, `cover.spec.ts`.

## Rules and pitfalls

- Pages, sources (`loadCites`) and every citation in the scripts (`allCitations`) are read when it opens and again on
  going back to the list; a page's save reloads them.
- A `[[link]]` names a page by its path or its title, any case; a page that isn't there opens empty, and Edit makes it.
- Never in Review (the user): the Editor passes the Wiki tab only in Write.
- Titles, page text and people are `data-hide` (Feedback's Cover); the app's words aren't.

# `src/screens/WikiPage.svelte`

One wiki page (AP-69, board B): its Markdown shown (`lib/wikitext.ts`) with pictures and calculators (`WikiFile`),
links to other pages, "Cited in" (scripts and rows) and "Linked from" (pages). Edit swaps in the Markdown; "Save as a
major version", Versions and Bring this version back.

- **Used by:** `Wiki.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`.

## Rules and pitfalls

- Saves 1.5 s after typing and on Done; the page is read again first and someone else's save meanwhile is combined
  with `combinePlans` (their new lines after yours), as the plan does. A failed save tries again every 6 s.
- No History for every save (the user): only "Save as a major version" keeps one. Bring back keeps the page as it is
  now as a version first.
- + Add a file copies a file from the computer into wiki/assets; Reuse a file… opens the asset browser in its wiki
  mode. Either puts `![[name]]` on its own line after the caret's line.
- Each HTML piece is wrapped in `data-hide`, not the whole page, so a calculator's caption (the app's words) shows in
  Feedback's picture.
- "wiki: page" (AR-10): each page from the click until its text is read and drawn (`shows`, as the page stays
  mounted from one page to the next).

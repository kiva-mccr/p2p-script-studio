# `src/screens/CiteCard.svelte`

A citation's card (AP-8, board 2): the source's title, people, publisher, date, excerpt (text or picture) and note,
or a wiki page's first words; Open link ↗, and in Write Change source and Remove citation.

- **Used by:** `TextField.svelte` (the caret in a tag), `FilesCell.svelte` ("Credit [1]"), `Review.svelte` (a click
  on a mark, no buttons). **Tests:** `tests/e2e/citations.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Its buttons keep the focus where it was (`mousedown` prevented), so Remove still knows which tag the caret is in.
- The excerpt picture is an object URL, revoked when the card closes or the source changes.
- "Open in the wiki" (AP-69) shows only while Write is open (`wikiNav.here`); it opens Write's panel on the page.

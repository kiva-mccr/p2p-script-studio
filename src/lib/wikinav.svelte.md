# `src/lib/wikinav.svelte.ts`

Opening the wiki at a page from elsewhere (AP-69): `openInWiki(key)` (a citation card's "Open in the wiki") asks; the
Editor opens Write's side panel on its Wiki tab; the Wiki goes to the page or source.

- **Used by:** `screens/CiteCard.svelte`, `Editor.svelte`, `Wiki.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`.

## Rules and pitfalls

- `here` is true only while Write is open: the card offers "Open in the wiki" only then (Review has no Wiki).
- `done` is the last ask a Wiki went to, so a Wiki mounted again later (the panel closed and opened) doesn't jump back.

# `src/screens/WikiSource.svelte`

A source as a wiki page (AP-69, board D): its fields, excerpt (words or picture), notes and "Cited in". Edit changes
the fields in place and saves `wiki/sources/<key>.md` with `saveSource` (AP-8).

- **Used by:** `Wiki.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`, `cover.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Checks in the page (`role="alert"`, `novalidate`): a title is needed; a link starts with http(s).
- No major versions for sources (pages only); the key never changes, so citations keep working.

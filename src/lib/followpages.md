# `src/lib/followpages.ts`

Follows the `[[Page]]` links in wiki text drawn as HTML by `pageChunks` (a source's notes in `WikiSource.svelte`, an
older version in `WikiPage.svelte`). The live box (`lib/livemd.ts`) follows its own.

- **Used by:** `screens/WikiSource.svelte`, `screens/WikiPage.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`.

## Rules and pitfalls

- The links are `href="#"`: without this a click went to "#", which is the script list, or did nothing.

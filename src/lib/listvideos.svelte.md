# `src/lib/listvideos.svelte.ts`

The script list's published videos (YT-1): `ListVideos.read(names)` reads video.md of each published script named,
four at a time, into `found` (by folder name, with the script's folder for its thumbnail).

- **Used by:** `screens/List.svelte`. **Tests:** `tests/e2e/publishedlist.spec.ts`.

## Rules and pitfalls

- One more small file per published script, read after the list shows: never part of the list's facts
  (lib/scriptlist.svelte.md), its fingerprint or the shared summary, so the list's first paint and its cache are as
  they were. A published row keeps its taller shape while the file is on its way.
- Read again at each look (the list's `load`): the file is small and written whole, and nothing else says it changed.
- A newer `read` wins over one still running; a file that can't be read keeps what was shown.
- `line` (YT-1c): the name of the open branch the video was published from, read from the branches only when
  video.md names one. A closed or missing branch gives '', so the script doesn't count as published by it.

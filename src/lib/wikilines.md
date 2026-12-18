# `src/lib/wikilines.ts`

A wiki page read line by line (AP-69, split from lib/wikitext.ts in SM-3): `bodyOf` (front matter off), `filesOn`
(the file each line shows on its own, outside code), `titleOf`, `swapFile` (WK-1). No marked, so the start-up can
read titles and swap files without fetching it.

- **Used by:** `lib/wiki.ts`, `lib/sources.svelte.ts`, `lib/wikitext.ts`. **Tests:** `tests/unit/wikitext.test.ts`,
  `tests/unit/madefile.test.ts`.

## Rules and pitfalls

- A file is shown only from `![[name]]` or `![words](assets/name)` alone on a line, and only by a plain name (no
  path), so a page can't reach outside the wiki's folders. lib/livemd.ts has its own copy of `EMBED` for the live box
  (FT-1 may join them).
- `filesOn` is the one reading of which lines show a file: `pageChunks`, `embedsOf` and `swapFile` all use it, so a
  name inside a sentence or code is never shown, counted or swapped. Its fences follow CommonMark as marked does (at
  most 3 spaces in; closed only by the same character, at least as long), or a file line could be code to one and a
  picture to the other (fresh-eyes review).
- `swapFile` (WK-1): front matter lines are left alone too. A new name with a space is written `![[name]]`:
  `PICTURE` takes no space, and the line would show as text (found by the fresh-eyes review; the words in
  `![words]` are lost then).

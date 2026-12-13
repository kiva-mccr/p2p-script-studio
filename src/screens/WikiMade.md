# `src/screens/WikiMade.svelte`

The offer under a wiki calculator for a file it made (WK-1, mock-up https://claude.ai/artifact/SbXgfTJD5xCQRXzMFpLeDZ,
Kiva's picks 2026-12-13): "It made <name>" with Save to the script's files and Save to the wiki's files (only the
wiki's, as "Save as a new file", when no script is open), and when the name is there already, Replace it or Keep both.

- **Used by:** `screens/WikiFile.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing is ever written over (the folder's rule, lib/files.md). Replace is a swap: the new file gets a new name,
  and what showed the old one shows it instead (the open script's rows through `plugging.at.swapper`, the wiki's
  pages through `swapWikiFile`). The old file stays, so History and a page's major versions still show it. Kiva chose
  this over writing over the file.
- "Already there" is the newest copy of the name (`newestCopy`: "chart 3.png" when 1 to 3 are there), so a second
  Replace swaps out what the first one put in, not the first file again.
- The script's side goes through the Editor (`plugging.at`: `keeper`, `newest`, `swapper`); a published script takes
  no file, and the Editor's own message says why beside "It wasn't saved".
- No button works for half a second after the offer shows (it pushes the page down under the pointer).
- A file's name is the calculator's words: `data-hide`.
- The mount inside the page's box is made again when the page's text changes around it: `onSwapped` (the page reads
  itself again) is called only after the swap is written.

# `src/lib/sources.svelte.ts`

The team's sources and wiki pages for citations (AP-8): `loadCites` reads `wiki/sources/*.md`, every other
`wiki/**/*.md` page and `wiki/citations.json` into `cites`; `saveSource`, `saveSettings`, `pictureUrl` (an excerpt
picture), `findCite`, and `citeKit` (what a field needs to draw and add citations). Format: docs/wiki.md.

- **Used by:** `screens/Editor.svelte` (loads on open), `Write.svelte`, `Review.svelte`, `Print.svelte`,
  `CitePicker.svelte`, `SourceForm.svelte`, `CiteCard.svelte`, `CiteSettings.svelte`. **Tests:**
  `tests/e2e/citations.spec.ts`, `tests/unit/sources.test.ts`.

## Rules and pitfalls

- The wiki is outside `.studio/`, so a source is written over when saved again (not written once): it is a page
  people edit, like script.md. A file that can't be read (half-synced, empty while being written) is skipped.
- The picker loads again each time it opens, so a source someone else added shows without reopening the script.
- `citeKit` takes the citation order as one string: Write and Review derive it from the script, so typing that
  doesn't change the order keeps the same kit and no other cell redraws (PF-5's concern).
- A new source's key is picked against the files in `wiki/sources/` as well as `cites` (KP-16, the user's go
  2026-12-13): a teammate's source of the same title saved since the wiki was read isn't in `cites`, and was written
  over without a word, its picture too. Any file's name counts, a picture's as well.
- `saveSource` takes the picture through `usable` (FT-2, lib/usable.md): a HEIC is kept as a JPEG.
- `pictureUrl` only opens a plain file name in `wiki/sources/` (no `/`, no leading dot).
- `saveSettings` writes citations.json in turn (`inTurn`, lib/inturn.md): Settings changes the mark and the style one after the other, and two writes at once could leave the older (seen once on GitHub's runner, 2026-12-09).

# `src/screens/WordPages.svelte`

A Word file's pages in the big view (EX-32; Kiva's pick 2026-12-18: "page 1 loaded instantly", then more pages as you
scroll): page 1 is the big copy kept when the file's preview was made (`bigWordPage`, lib/preview.ts); each later
page is a grey place with "Page N…" until it scrolls within 200 px of view, then drawn in the locked box
(lib/wordpage.md).

- **Used by:** `screens/LookBig.svelte`. **Tests:** `tests/e2e/previews.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The file is drawn in the box once, when the first later page is wanted, and kept there for the rest; the box goes
  when the view closes or shows another file. Nothing is drawn for a file looked at and left on page 1.
- A page that can't be drawn says so in its place, never an error.
- The pictures are the team's file's words: `data-hide` (Feedback's Cover).
- The later pages' places are watched only once page 1's picture has loaded: before that they sit at the top of the
  view, all "near", and page 2 was drawn on opening (seen under load, 3 runs in 6, 2026-12-18).

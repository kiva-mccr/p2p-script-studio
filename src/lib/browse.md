# `src/lib/browse.ts`

Finding a file in the asset browser (AS-16a, Kiva's picks 2026-12-13): which kind chip a file is under (`chipOf`,
`fits`), and Find (`findIn`), which forgives typos with uFuzzy (Kiva's pick over a plain match).

- **Used by:** `screens/KindChips.svelte`, `screens/SharedFiles.svelte`, `screens/Assets.svelte`.
  **Tests:** `tests/unit/browse.test.ts`.

## Rules and pitfalls

- A file's kind is `fileKind` (lib/filekinds.ts), so it agrees with the previews: a TIFF is a picture, a file with
  no known kind (a .pptx, a name with no dot) is a document. A "to find" note is under no kind, only All and
  "Needs doing" (AS-37b: `needs`, set by the Assets tab for a note or a missing file; no other screen sets it, so
  the chip, left out when it counts none, shows only there).
- Recorded voice-over takes are never in the browser at all: they live in the script's `voice/`, and the browser
  lists only `assets/` and links (Kiva, 2026-12-13: "sounds should only be the manually uploaded ones").
- Find keeps the list's own order and never ranks: the groups (this script, then the others) stay as they are.
- Two uFuzzy searches are joined: intraMode 1 forgives one wrong, extra, missing or swapped letter in a word of four
  letters or more ("thnder", "snowplow"); intraMode 0 with intraIns lets letters be left out of a short word ("lef").
  Words may come in any order. Dashes, underscores and dots count as spaces, so "leaf closeup" finds leaf-closeup.jpg.
- Too many words for uFuzzy to try every order (it gives null): a plain "contains" instead.

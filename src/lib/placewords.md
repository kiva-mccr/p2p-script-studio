# `src/lib/placewords.ts`

The format word `place` (clip unification step 6, AS-30e, Kiva's go 2026-12-16; words from the mock-up): `readPlace`
reads one part of a row's Timeline line (`place fills: …`, `place shares[ at …]: …`, `place on top …: …`), and
`turnsPart` / `topPart` write one. `assignCuts` says which cut starts each picture where the words alone can. The full
grammar is in docs/script-format.md.

- **Used by:** `lib/timeline.ts` (`readChoices`, `changeChoices`). **Tests:** `tests/unit/placewords.test.ts`,
  `tests/unit/timeline.test.ts`, `tests/unit/inset.test.ts`.

## Rules and pitfalls

- It imports nothing from lib/timeline.ts (which imports it): the types are its own, the same shapes.
- A clip on top's stitch (SW-1, lib/stitch.ts) is taken out of its words first (`readStitch`) and written after its
  `for` (`writeStitch`); its words are quoted, so ` then ` and commas inside them never split it.
- The old words still read, and a row is only written in these words when it changes (`changeChoices`); `writeChoices`
  alone still writes the old words (it has no row, so no Files to list).
- Files stay the truth for which pictures there are and their order. A `fills` part only shows the pictures and their
  cuts; a `shares` part says who shares a place (`same`), its box, and the cuts of the one place that turns.
- Cuts are said per picture only when the words can say it (only word cuts, or one time per picture): mixed word and
  time cuts are put in order by the take, so they stay in the old `cuts at` part.
- Clips on top: one part per run of clips in one place in the line's order (each starting no earlier), so their order
  (`n`, the clip's identity in the panel) never changes. A path with a comma, a quote, a colon or ` then ` is quoted.
- Place keys (`top left small`, `at 4% 4% size 25%`) are unchanged, so the front matter's `layers` need no rename.

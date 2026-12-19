# `src/lib/examplesalt.ts`

The example's script caught mid-review (BX-20): "Why Is the Sea Salty?", Maya's first script, on its second round
with Ana, Leo and Kiva. Words only, no files: it is there to show Review and History. `fillSalt` writes its plan, a
History (Maya's draft over three mornings, r1, a send back, two split-off lines of which Leo's is joined and closed
and Kiva's stays open, r2), six suggestions (two accepted, one rejected with a reason, three open, one of which would
put accepted words back), six comments (three resolved, two of those kept as lessons, two linking to a row), three
flags (two "Needs a source") and Kiva's note for the next send back.

- **Used by:** `lib/example.ts` (`fillScripts`, loaded only when the example is made), so both examples get it.
  **Tests:** `tests/unit/examplesalt.test.ts`.

## Rules and pitfalls

- The story is read backwards from docs/example's `script.md`, the text as sent the second time: rewording a row
  there can lose an edit, a quote or a suggestion's words, and the test says which.
- The wording is meant to sound like people (Kiva, 2026-12-19: no "AI slop wording"): short spoken lines, reviewers
  who disagree, a joke. Keep new lines that way.
- `edited` and `savesBefore` are handed in (`tools`): importing them from example.ts would be an import loop.
- Its two sources are real USGS pages (docs/example/wiki/sources/usgs-*.md), summed up, not quoted: the pages
  could not be opened from the build container (docs/known-gaps.md). Rows 9 and 14 are unsourced on purpose and flagged.
- Node-safe like `fillScripts` (the big example's build runs it): no fetch, nothing only a browser has.

# `scripts/bigexample/features.ts` (BX-18d)

Where the big example shows each entry of `docs/features.md`: in its own content (with what must be found in the
built folder, and how often), as a tool with a bold line on the wiki's "Try everything" page, or as the website's own
(set-up, helpers, security), which no folder of scripts can show.

- **Used by:** `build.test.ts` (`everyFeature`, against the built folder), `tests/unit/bigexample-features.test.ts`
  (the two lists against each other, on every pull request).

## Rules and pitfalls

- A new entry in `docs/features.md` needs a place here in the same pull request, or the unit test fails. Prefer the
  example's content, shown twice (Kiva: "every feature and more than once"); a tool gets a line on
  `episode/wiki/Guides/Try everything.md` that names the row to try it on; `app` is for what a folder can't hold.
- A name here is the entry's bold words without the colon, exactly. Two entries are both called Review: one place.
- Giving a feature a place in the example's content changes `scripts/bigexample/`, so it builds a new release.
- The comments' proofs match the files as the app writes them (`"kind": "flag"`, with the space).
- Not shown yet, though the content could: a quick fix and an approval in the History, a row with two takes, a file
  missing on purpose (ROADMAP.md, BX-19). Sketch is in since 2026-12-19.

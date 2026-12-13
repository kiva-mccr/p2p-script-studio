# `src/lib/rowspan.ts`

Two versions of a script cut down to the rows where they differ (AR-2): `rowSpan(a, b)` gives each text's stretch
(whole lines, from a heading) and how many rows are above it, the same in both. Everything outside the stretch is
the same text, so the same rows in the same order. History's titles (`summary`), the timeline's labels (`touched`)
and where comments land (`changedCells`) read only the stretch: versions of a long script mostly differ in a row or
two, and reading all 300 rows of 2,000 versions made History open slowly and listing every version take minutes.

- **Used by:** `lib/history.ts`, `lib/historycomments.ts`. **Tests:** `tests/unit/rowspan.test.ts` (edge cases and
  the every-feature variants, held to reading both scripts whole).

## Rules and pitfalls

- `null` means read both whole: a `\r` in either text, front matter or lines above the first heading that differ,
  front matter that never ends, or a row with no id or the same id as another row. A whole read matches rows by id
  across the script (with repeated ids mended, `parseVersion`, KP-30), so a doubled id far from the stretch can still
  change which rows match; giving up keeps the answers the same as a whole read.
- The stretch starts at the last heading before the line the texts first differ on (never that line itself: its
  first characters may read as a heading in one text only) and ends before the first heading whose whole line is in
  the common end, without the newline before it, so it splits into the same lines as the whole text does.
- Identical texts give empty stretches. `summary` reads whole when no row in the stretch changed, for the status, the
  title and the sections.
- Texts are compared a block at a time (`common`): a loop over characters took half a second for 2,000 versions.
  Whether a text's ids are its own is kept by text (up to 5,000).

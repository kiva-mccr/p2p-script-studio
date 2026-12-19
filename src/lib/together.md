# `src/lib/together.ts`

Two boxes that scroll together, each at its own pace (Kiva 2026-12-19, pick "Row by row", mock-up
https://claude.ai/artifact/RDTZCeNnd8bMdYwQgScZtT). `{@attach together}` on the boxes' parent; each box has
`data-together` and marks where the same places start with `data-at="1"`, `"2"`, … (place 0 is the box's top).
Scrolling one puts the other at the same place, the same share of the way through it (`placeOf`, `topOf`).

- **Used by:** `screens/ExportScreenplay.svelte` (Fountain's file and look; a place is one of `screenplay()`'s scenes,
  the file's pieces from `fountainPieces`). **Tests:** `tests/unit/together.test.ts` (the sums),
  `tests/e2e/export.spec.ts` ("Fountain's two previews scroll together").

## Rules and pitfalls

- Library check (2026-12-19): syncscroll, scryll and coordiscroll only match how far down (a percentage), which
  drifts when one side's rows are taller; none matches by place. VS Code and Joplin do it this way (marks + sums).
- The scroll a box is given fires its own scroll event: `given` keeps the scroll as the browser kept it (rounded,
  clamped at the bottom), and that event is let go, else the two boxes would drive each other.
- A place with no mark is joined to the one before it (`filled`: it starts where the next marked one does, so the
  one before spans both). A place that draws nothing (an empty span) has a share of 0. A place one box lacks
  (shouldn't happen: both come from the same list) sends the other to the end of its last place.
- Marks are measured on every scroll (a few dozen rects): fine for an export preview; a long list would want them kept.

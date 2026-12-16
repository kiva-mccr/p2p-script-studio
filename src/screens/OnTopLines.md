# `src/screens/OnTopLines.svelte`

The right half of "On top of the picture" (AS-26, direction C): one line for each place a row's clips use, with its
number (as in the frame), its files in turn, and a short time strip from the row's start to a little past the latest
end (`stripSpan`), a dashed mark where the row ends. Each clip is a bar with the inset lane's handling (AS-22): click to
pick, drag to move, drag its right end to trim; on a bar ← → move it a tenth of a second, Shift+← → trim it, Delete
takes it off; its right-click menu has Back to its own length and Remove. Its aria-label is the lane's
(`Inset <name>, <n> s in, for <n> s: …`).

- **Used by:** `screens/OnTopPanel.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Snapping (Kiva's pick A, 2026-12-14, kept): a moved bar's start or end, or a trimmed end, lands on the row's start or
  end or another bar's start or end within 8 px (`snapTo`); Alt drags freely; keys never snap. `land` is used for
  drawing and letting go alike; its line is `data-snapped`.
- A bar is never dragged before its row's start (the strip starts there). Let go past the dashed mark, `placeInset`
  moves it to the row under that moment, and the tracks pick that row and the clip (the panel follows).
- The strip's width is read when a drag starts (in the pointer's handler), never while the panel is being made.
- A bar's key is `<row id>/<n>` (its row and its place in the row's line): moving it to another row gives it a new
  key, which the tracks pick again (it goes last in its new row). A move is rounded to a tenth from its row's start by
  `placeInset`, never snapped there.
- A drag under 4 px is a click (pick or unpick); the move or trim is written once, on letting go.

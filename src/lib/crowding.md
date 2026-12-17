# `src/lib/crowding.ts`

What on History's timeline would sit on a line's name (#780): "You are here" above its dot (a line of few dots has its
name right over it), and an official version's "from …" (seen on the example: "from Shorter cut" ran into "Shorter cut ·
Leo · in review"). Measured on the page, once drawn, since the names' widths are the browser's.

- **Used by:** `screens/HistoryTree.svelte`. **Tests:** `tests/unit/crowding.test.ts`, `tests/e2e/history.spec.ts`
  (#780).

## Rules and pitfalls

- "You are here" is measured as if above, whatever side it is on now: measured where it is, a tag moved aside would
  clear the name and go back up, and flip every frame. Its size is the inner pill's: the box round it is 200 px wide
  above and only the pill's width aside, so measuring that box changed the answer with the side (fresh-eyes review).
- Above, it must clear the names, and the labels and dots of the line above too (lines are 76 px apart, `LANE`), or it
  covered their row labels.
- The zoom scales the box and every child back by `--s`: the tag's scale on screen is its drawn height over its
  `offsetHeight`, and the distances given (`up`, `side`) are times that.
- A "from …" hidden for being crowded is `visibility: hidden`, so it is still measured, and stays hidden.

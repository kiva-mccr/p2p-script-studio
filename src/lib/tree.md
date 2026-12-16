# `src/lib/tree.ts`

History as a timeline (HI-4a, the first stage of HI-4; mock-up agreed by the user 2026-12-09,
https://claude.ai/artifact/PPCoEAeVVXPHxH1QSiqRCk). Two steps, both plain functions of what they are given: `tree`
says which line each version is on, `layout` says where every dot, pill, line and name is drawn. `newest` keeps the
last few nodes, `fold` makes one dot of saves on the same rows, `rowsLabel` words a dot's label. Nothing is read or stored: the lines are worked out from the
versions' `parents` as they are today.

- **Used by:** `screens/HistoryTree.svelte`. **Tests:** `tests/unit/tree.test.ts` (each rule, and 150 histories made
  at random at three widths: no broken number, every dot in the box, no two dots in one place),
  `tests/e2e/history.spec.ts`.

## Rules and pitfalls

- HI-5: `fold`'s `small` makes a plain save a tick (`small` on its node): it never folds and nothing folds into it,
  so a save of words after a tick starts a dot even on the same row. `layout` counts places in dots' rooms (`at`): a
  tick takes `TICK` of one and the dot after it `AFTER_TICK`; with no tick every place is its index, as before.
  Compare `at[i]` with `old`, never `i`. A tick's `half` is at most 9, so two never share a click.

- Official versions (`isOfficial`) are the pills of the main line (lane 0). Every other version is a dot on the
  working line (lane -1, above). A save made after an official version carries on from the save under it (`work`):
  the pill is not on the working line.
- A line with no dot is not returned: with no official version yet there is no main line to name (seen in the
  example: "Main line · reviewed" beside nothing). The box is only as tall as the lanes in use, so the first pill makes it taller.
- A second save made from the same version starts a line of its own ("Saved apart", named by who saved it), below
  first, then above, further out each time (`sideLane`). A merge (more than one parent) is a ring on its first
  parent's line, and closes the line whose newest dot it took in. These lines are only what today's files show:
  named branches that hold their own text are HI-4c.
- A version saved in a named branch (`branch`, HI-4c) is on that branch's line, named from `named` (its record;
  "Branch" until the record has synced), in the next side lane. `go` says which lines can be worked in: '' for the
  working line (script.md), the id for a named branch, nothing for the main line and saves apart. `mine` is the
  line of the newest save of the branch the person is in, not of the newest save of all.
- #790: a named branch whose first version was made from an official version forks from that pill, as Split Off's
  preview draws it; a plain save after a pill still carries on from the save under it (`work`).
- `preview(…, apart)` is Split Off's preview: the same ghost dot on a new line with that name, in the first lane no
  shown line uses.
- A version whose parent is not among the versions (a file not synced yet) follows the one before it in time, as
  History's own "compared with" does.
- `fold` makes one dot per row first changed (the user's pick, 2026-12-09, from "any time a different line is first
  affected to be a node"): a save joins the dot before it on its line when every row it changed is one that dot
  already changed. Rows are named by id, so adding a row above does not split a dot. A save that changed no row, a
  pill, a merge and anything the caller passes `null` for never folds. `members` says which nodes each dot stands
  for; lines that left any of them now leave the dot, which sits where its first save was, so every line still
  runs left to right.
- A node's `from` is the dot it continues and `also` the dots it took from; both are positions in `nodes`. After
  `newest` they are renumbered, a parent left off is dropped, and `cut` says the line comes in from the left.
- Lanes bend (`laneOf`): once a closed line has ended, lines outside it move a lane in, so the lane of a branch
  depends on the dot. Ask `lanes[i]` for a dot and `lineLane` for a line above a dot, never `branch.lane`.
- `layout` never draws narrower than `NARROWEST`: under that the newest dots' room would not fit, and the drawing is
  dragged to see the rest (lib/panzoom.svelte.md).
- `z` (History's zoom over how much dots grow) moves nothing: it only lets squeezed dots and their labels show as
  they would with that much room.
- A long history squeezes its older part (`old`, `tight`) once an even step would be under 26 px; the newest 12
  keep 36 px each. `tiny` tells the screen to draw a small dot there.
- `roomFor` (HI-8) picks the labels shown: one shows only where it keeps clear of those already kept on its line;
  lit, official and this person's newest dots claim room first, then the newest back. The screen passes widths and
  places in the drawing's units (a label is drawn at `s`, so its width there is its width on screen times `s`).
- Lines are returned in drawing order: plain ones, the white edges of bridges, then the lines that hop. A new kind
  of line that hops goes in `over`.
- `preview` adds what a join would make as one more node (`ghost`), drawn in dashes by the same code as every real
  dot, so what is seen before a join is what is got after. `layout`'s `room` holds its place open all the time:
  nothing moves under the pointer when it shows. Dashes over dashes look darker (the user saw it in the mock-up), so
  a stretch two dashed lines would share is drawn once.
- `glides` (the join animation, HI-4f) is one stretch per dot a preview takes from, along its line from the first
  dot of it drawn, with `dy` to the new dot's line; nothing without a ghost.
- A named branch ends only when its record says `closed`; taking its newest dot into a join does not end it (that
  rule is for saves made apart, which have nowhere to go on).

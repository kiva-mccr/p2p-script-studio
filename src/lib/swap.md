# `src/lib/swap.ts`

Swapping a clip between the row's pictures (a collage's place, a sequence in a place, the row's sequence) and the
clips on top (Kiva 2026-12-16: "easy ways to swap stuff between being used as a collage/sequence or inset"; mock-up
https://claude.ai/artifact/BjUKe7nm4uyMfsZuWmCRtB, her picks: Use as and drag, "stays where it was"). `swapWays`: what
a clip can become; `swapped`: the row's Files and Timeline line after one swap; `swapIn` finds the row by id;
`swapActs` makes the ways a right-click list.

- **Used by:** `screens/Timeline.svelte` (`swapClip`, the preview's boxes), `screens/TimelineTracks.svelte`,
  `screens/InsetStack.svelte`, `screens/InsetPanel.svelte` (through `UseAs`), `screens/TimelinePanel.svelte`,
  `screens/PictureLine.svelte`. **Tests:** `tests/unit/swap.test.ts`, `tests/e2e/swap.spec.ts`.

## Rules and pitfalls

- `freeSpot` is also lib/addas.ts's, for files added on top.

- The clip's Files line is never changed, edit, credit and ` (timeline)` and all: only its place in Files (the order
  says who shares a place) and the row's Timeline line. One `onFiles` call: one Undo step.
- "Stays where it was": a clip from on top keeps its box as a place set by hand; a picture going on top starts at its
  turn (less a run-on it waits for), lasts it and `stops` at the row's end, at its place's box (a picture that filled
  the frame goes to the top right, small). When the count of places changes, every place keeps where it showed (set
  by hand, the layout dropped), except a picture split out of a shared place, which gets the layout for the new count
  (as the mock-up showed).
- One place left is a sequence filling the frame (`collage` off); a box filling the frame is then dropped.
- Cuts belong to the one place that turns: a picture leaving it takes its own cut (a word or a time); any other change
  of which place turns drops the cuts, which would otherwise land on another place.
- A clip on top whose file another clip on top uses can't come into the row (it would show as a picture and stay on
  top): no ways for it. A clip on top that ran past its row ends with the row; `said` says so.
- Fresh-eyes review (PR 822): a row with no words keeps its length (`lasts`) when a swap changes its pictures, or
  a silent row's only picture going on top would take the row (and the clip) with it; a turn partly under a run-on
  keeps only what showed; cuts no place used are dropped when a place starts to turn; `clip runs`/`waits` goes back
  to `stops` when another picture becomes the last; a clip going on top takes its box, else the first free small
  corner where no clip on top of its row plays then; a clip on top with no Files line has no ways.
- Only what went on top leaves the row (KP-61): a turn wholly under a clip running on from an earlier row shows
  nothing, so it isn't put on top and stays in its place. If nothing went, the swap is `refused` with a line saying
  why: the collage had turned into a sequence with no word.
- The menus name places by number, never a file: a file's name is in Feedback's pictures only inside `data-hide`
  (AddMenu's `of`).

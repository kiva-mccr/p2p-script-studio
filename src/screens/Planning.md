# `src/screens/Planning.svelte`

The side panels' content and the plan itself. Each of Planning, Comments and Wiki docks on the left or the right of
the script (DK-1): `lib/docks.svelte.ts` keeps where, `SideDock.svelte` draws a side, and this file draws both sides
inside one `Lift`, with the two halves of the window a carried tab can be put down on.

The planning panel (AP-24, mock-up 23): a "Planning" tab on the edge of Write and Review opens a 380 px panel
beside the columns for learning goals, an outline and notes. One `TextField` with `lists` (bullets, numbers, tick
boxes). Kept in `plan.md` beside script.md (`lib/planning.ts`).

In Write the same panel has a second tab, Comments (RV-13, board 37): the edge shows "Planning" and "Comments · 3"
when closed, and a Planning · Comments switch when open. Review keeps only Planning (its comments are beside the
script already).

The plan is shown (`NoteText.svelte`), not typed in, in Review (RV-26, board 82) and Write (AP-71, #395): its tick boxes
are real check boxes that tick with a click and save as typing does. A click on the words swaps in the `TextField` with
the caret where it landed; Esc or a press outside the box goes back. No Edit button and no hint (the user tried
double-click with a hint and chose one click). Enter on the focused plan opens it from the keyboard.

- **Used by:** `Editor.svelte`. **Tests:** `tests/e2e/planning.spec.ts`, `comments.spec.ts`, `docks.spec.ts`, `tests/unit/planning.test.ts`.

## Rules and pitfalls

- It saves itself, apart from the Editor: 1.5 s after typing, when the tab is hidden and on leaving; a failed save
  tries again every 6 s. No History versions: the plan is notes, not the script.
- Before writing, plan.md is read again; someone else's save meanwhile is combined (`combinePlans`), so their new
  lines are kept after yours. With nothing waiting, it looks whenever the Editor's 5 s check looks inside the script (`looks`, PF-15: a note
  about the script, or the full look) and shows their change quietly.
- A panel pushes the columns (a flex item, `position: sticky`, SideDock.md), never covers them unless grown. In Review at 1280 px the comments go under the
  script while it is open.
- Where each tab is, open or closed, are this browser's (lib/docks.svelte.md), like folded columns. The Editor makes
  the `Docks` and opens Comments from a bubble or after a send back (`side.show`). This file stays
  mounted when a side is closed or a tab moved, so a plan being saved isn't lost.
- A carried tab is taken by the half of the window it is over (`.half`, a `Droppable` each, always in the page so the
  library can measure it, shown only while a tab is in the air); let go on its own half, or Esc, and nothing moves.
  This `Lift` doesn't scroll the page (`scrolls={false}`): the tabs sit at the window's top edge.
- The plan's box is found through `plan` (its own element), never through a panel: there are two sides now.
- The tall text box (`min-height: 50vh`) is only for the plan (`.plan`), not the Comments tab's boxes.
- The shown plan starts again on each switch between Write and Review (`editing` resets when `review` changes). Its
  lines come from `planLines`; a tick goes through `flipTick` and `changed`, so it saves and combines like typing.
- An empty plan is the text box at once (`typing` is `editing || !lines.length`); focus in the box sets `editing`, or
  the first typed letter would swap it for the shown plan.
- A click on a box or a link doesn't open the box, nor does a click that ends a selection (copying words).
- The caret after a click: `caretPositionFromPoint` gives the shown words before it, and `placeIn` matches
  them against plan.md's line, skipping marks that aren't shown (**, links, "- [ ] "). An equation's shown text
  doesn't match its source, so a click on one can land at the line's end. The panel body then scrolls so the
  caret sits at the height of the click.
- Leaving: a window `pointerdown` outside `.typing` (the box and its list buttons), or Esc in it (not for an empty
  plan, which has nothing to show).
- Its footer is `aria-live`, not `role="status"`: tests find the script's save status by that role.
- Write's panel has a third tab, Wiki (AP-69): `wiki` is its content (`Wiki.svelte`), never in Review. Every tab can
  open wide since DK-1 (before, only the wiki: 720 px or 60% of the window).
- The tour's Wiki step (Tour.svelte) sends `tour-wiki`: true opens the Wiki tab, false puts its side back as
  it was before it (`docks.snap`, `put`; only if the tour changed it). The ring's mark (`data-tour="side"`) is on the
  side of the tab last asked for.
- `panel: side` (AR-10): opening the panel or switching its tab, from the click until it shows. `panel: Planning` is
  the panel made with the script, open or folded.
- `locked` (YT-1c): the Planning tab and its edge tab are not drawn; a panel left on Planning shows Comments.
  In Review, where the panel is only the plan, the Editor leaves the panel out.

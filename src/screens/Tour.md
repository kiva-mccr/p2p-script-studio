# `src/screens/Tour.svelte`

The guided tour's card and dimming (AP-34, board 53): a ring round the part a step points at, the rest dimmed and
not clickable, and a card beside it (below, above, right or left, whichever fits) with Skip tour, Back and Next,
ending on "Your turn". → and ← step, Esc skips. The steps are what the screens declare (TR-1, `lib/tour.md`).

- **Used by:** `screens/Editor.svelte`, only in the example (App.svelte passes `tour`, which goes up when Take the
  tour is clicked). **Tests:** `tests/e2e/tour.spec.ts`, `tests/e2e/meet.spec.ts` (the helpers part).
- **Tour:** none (it draws the tour).

## Rules and pitfalls

- A tour that starts answers the welcome (`helpers.welcomed()`, HP-7), so its card never sits beside the tour's.
- A tab's tour waits only for its first part to be drawn (the script takes a moment to open), checked every frame, and
  shows step 1 at once (AR-10k, the user's pick, 2026-12-10). It used to wait for that part to hold still (checked every
  0.1 s) and for every later part (up to 1 s): 180-420 ms of the first step, the tab itself taking 16-50 ms. Now the
  ring follows the part while pictures come in, and scrolls to it again if it moves off screen (`inView()` in the
  follow loop). A later step's part is looked for when its step comes, up to 1 s (who was here is read from the
  folder); one still missing then (a hidden note) is left out and the count drops by one.
- Parts that only show on hover (a row's tools) are shown with the `tour-on` class (`app.css`). Pieces beside the part
  marked `data-tour-with` are ringed with it: a row's flag and § sit outside its tools. Never mark repeated
  siblings (every row) as pieces: the ring would cover them all.
- `again` is read once when it mounts, so opening another script after Take the tour doesn't play it again.
- The column heads stay up under the top bar (`data-tour-over` on Write's and Review's heads): `inView()` scrolls a part
  down by what still covers it after `scrollIntoView`, or a row's first line sat under them (Kiva, 2026-12-19). A new
  part that stays up over the page's top gets the mark too.
- A part too tall for the card to fit beside it (a row at 1024 × 700) is ringed at its top only and the card goes
  under that (TR-3, Kiva's pick A); the same when a demo's keep-clear box puts the card on a tall part's foot. A small
  part inside a row (`[data-row]`) keeps the card off the rest of its row when there is room.
- A part with no size (the side panel redrawing as it turns to the Wiki) is skipped by `place()` and the follow loop:
  its box read as the page's corner and the ring slid there and back between Write's cards 5 and 6.
- The top bar stays up over the page and the timeline's drawer over its foot: a part under either counts as off screen
  (html's `scroll-padding-top` and `-bottom` are their heights). Before this, a step whose part sat just under the
  bar (Assets' Order, after step 1 scrolled the list up) was ringed behind the tabs.
- A sticky part (the timeline's drawer) is treated like one in the top bar and never scrolled to: it sits inside
  html's bottom scroll padding (its own height), so it always looked off screen and was scrolled for nothing.
- `unfold` steps open the drawer (`drawer()` sends `tour-drawer`); `finish` folds it, so every way out of the tour
  (Skip, Esc, Start playing) puts it back.
- `wiki` steps show the side panel's Wiki tab (`wikiTab()` sends `tour-wiki`, Planning.svelte opens it and puts the
  panel back as it was, open or shut, on its old tab); `finish` sends it too. The step is measured 150 ms after, once
  the wiki's list is read.
- The ring follows its part every frame while a step shows (issue #208): watching only the page's size and the window's
  scroll missed a part that moves without either (the top bar, the drawer, a panel scrolling). It slides only from
  one step to the next (`glide`, 0.25 s); a part that moves is followed at once, or the ring trailed behind a scroll.
- The ring is kept inside the window (`clientWidth`/`clientHeight`, not counting a scroll bar), so all of it shows:
  the drawer touches the window's foot, and its ring's lower edge was drawn off screen.
- A part marked `data-tour-pieces` is ringed round its children marked `data-tour-piece` only (the top bar's buttons:
  `.right` stretches over the bar's empty middle, so Play, share and export and Review's Approve or send back were
  ringed far too wide, Kiva, 2026-12-07); the part itself still gets `tour-on`.
- The page doesn't scroll while a tour shows (wheel, touch, scroll keys stopped; Kiva: scrolling broke steps): the
  tour scrolls each part into view itself. Space still presses a focused button.
- The hole's shadow keeps two parts on Feedback's step (the blue one see-through) and only its box transitions:
  `transition: all` from two shadows to one grew the blue ring over the whole window (a blue flash, Kiva). That step's
  hole has no padding, so the dim meets the orange outline.
- The card skips a place over a part marked `data-tour-avoid` (Feedback's sample box, a demo's `.keep`). When no
  place beside the part is clear (a helper's sign is small and its demo plays across the whole row), the card goes
  under what it keeps clear of, or over it (`beyond`).
- A step with `demo` (TR-2) gets a `TourDemo` once its part is ringed (`acting`, set at the end of `show`, cleared
  at its start and by `finish`), in place of the helpers' pointer, and ↻ Again on its card's first line (not with
  reduced motion, where the demo is a still). TourDemo.md has the rest.
- A tab's tour plays by itself only while helpers are on (KP-77): Turn helpers off on the welcome is a no to being
  shown round. Take the tour still plays it.
- Meet the helpers (HP-9, mock-up https://claude.ai/artifact/4ya8CvZ2UnPZSkbn9yTjN2) is the optional last part: a
  link on every "Your turn" card and a button on the welcome (`meet.asked`,
  lib/help.svelte.ts, taken here once this screen is there; from another tab it asks for Write first). One card per
  helper that is on (the cards declared for `'helpers'`, lib/tour.md), with the tour's own ring, dimming and keys, a pointer on the sign
  (Pointer.md), and each helper shown is `helpers.meet`: it does not introduce itself again (Intro.md). Finish opens
  Settings › Help and helpers (`settingsAsk.helper = 'all'`: nothing lit); with every helper off there is no card at all.
- Signs not on screen at rest are brought up for their card only, and put away by `release()` on every way out: the
  ⋯ is held on the first row (`meet.dots`, ActMenu.md), the row's keys are shown by `tour-on` (app.css), "Drop here"
  lights the cells through `fileDrag.on`, the wheel's words unfold the drawer. Each helper's card starts from the top
  of the page: lower down the first row's grips sat under the column heads.
- "Turn this helper off…" pauses the tour (`paused`: no card, no keys, no stopped wheel, so Settings scrolls) and
  opens Settings at that helper; when Settings closes the same card is back, or the next helper's if that one was
  switched off there. Esc in the helpers part only leaves it: it never skips the tabs' tours.
- Back on the first helper's card returns to the "Your turn" card it was taken from, on that tour's tab (`before`).
  Started from the welcome or the bar there is no such card, so no Back.
- The helpers part marks Write's tour seen when it ends: on a first visit Write's own tour would otherwise start
  over Settings the moment the part finished. Take the tour still plays it.
- Outside the example (TR-4) Editor.svelte mounts this screen only for Meet the helpers (`meet.asked`, then
  `meet.playing`, set before the ask is taken so the screen isn't dropped between the two); `again` is then undefined
  and no tab's tour plays. A helper's card with `tab` (Join, declared in HistoryTree.svelte, and Select words to comment, in ReviewRow.svelte (RM-2), which `meetHelpers` loads
  first so it is counted) shows that tab, up to 3 s for its screen; the others are on Write, and finishing goes back
  to Write. `peek: 'replies'` draws RepliesPeek in the card: the tour can't open the script list without leaving.
- A script whose Write tab is closed (in review, for a reviewer) can't show the helpers: they need Write.

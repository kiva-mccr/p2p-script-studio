# `src/lib/rowwindow.svelte.ts`

Only the rows near the screen are in the page (CR-10; the user chose it after the slowed-laptop run, which CR-4's
`content-visibility` passed only partly: the page still held 64,600 elements). In a script of more than 80 rows
(`window-from`), a Write or Review row (AR-1) more than 1,500 px from the window is an empty box (`.far-row`) of the height it last
had (180 px until drawn once), keeping `data-row` and `data-block`. A shorter script draws every row, as before.

The window itself is `lib/nearwindow.svelte.ts` (AR-1b), shared with the comment cards (`lib/cardwindow.md`): this
file is the rows' one, with the page as its view.

- **Used by:** `screens/Write.svelte` and `screens/Review.svelte` (the boxes, `rowsAre`, each its own window), `screens/WriteRow.svelte`
  and `screens/ReviewRow.svelte` (`near`), `lib/reveal.ts`
  (draws the row it brings), Find, the Editor's jumps, Write's Ctrl+Z and flag steps (`draw`).
  **Tests:** `tests/e2e/longscript.spec.ts`, `longreview.spec.ts`.

## Rules and pitfalls

- Write and Review each have their own window (`writeRows`, `reviewRows`, TS-1): Write stays alive while Review is
  shown (lib/aside.md), so its heights and boxes must outlive Review's. Each starts fresh (`rowsAre(ids, true)`)
  when its screen is made; Write's is paused while put aside. `draw` draws in both. A screen's row and its box both
  carry `data-row`.

- Code that needs a far row's fields (a box has none: no textarea, no label "Dialogue, row 200") calls
  `await draw(id or block index)` first. Code that only scrolls to a row can use the box: `reveal` draws it.
- A row drawn by `draw` stays drawn until it has come near once (or 3 s): the observer's first look at it, before
  the jump's scroll, would otherwise make it a box again at once.
- A row holding the cursor or an open window (`[role="dialog"]` inside it) is never made a box, so typing and the
  "Reuse a file…" window aren't lost when the page scrolls.
- A long script opens with its first 12 rows drawn (AR-10d, 2026-12-10: 40 made the opening freeze twice as long),
  the ones that fill a screen; the rest near the view come a few a frame after, as they do when you scroll. The
  timeline opens zoomed to show no more than those 12 (`fitZoom`, lib/timeline.md).
- A box's height is a guess until its row has been drawn once, so a place is kept by row (`lib/tabplace.ts`) and a
  jump checks it landed (`lib/reveal.ts`).
- Sections are always drawn (one line each).
- Drawing is speed-aware (CR-10b, the user's ask): the observer only queues rows; a frame pump draws them while the
  page moves under 2.5 px/ms, on screen and ahead of the scroll first, within 6 ms a frame (`flushSync` per row), and
  makes a row a box only after 0.8 s far. A jump (more than a window in one scroll) counts as still, so places and
  `reveal` land on drawn rows. Slowed 4×, scroll frames went from 83 to 17 ms (median).
- First tried (CR-4): every row in the page with `content-visibility: auto` on far ones. It halved the work per key,
  but the browser still checked every element; boxes take the page from 64,600 elements to a few thousand.
- e2e tests start with short scripts, all drawn; `window-from` sets the limit for a test that wants it lower.

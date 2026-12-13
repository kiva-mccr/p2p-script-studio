# `src/lib/pindown.ts`

Keeps the timeline's drawer on the window's bottom edge when the script is too short to fill the window (two rows or
fewer, Kiva's report, 2026-12-08). `position: sticky; bottom: 0` only holds the drawer there while the page goes on
below it; on a short page it sat right under the last row. `pinDown` sets `--pin` on the drawer, the room between the
page's end and the window's bottom, and the drawer adds it to its top margin. A page as tall as the window gets 0.

- **Used by:** `screens/Timeline.svelte` (`use:pinDown`). **Tests:** `tests/e2e/timeline.spec.ts` (short script; a side panel open from the start).

## Rules and pitfalls

- The page's height is where the drawer's parent (its column) ends, less the room already added (KP-33). Never
  the body's height: a side panel open beside the script (SideDock, as tall as the window) made a short or empty
  script look full when it was open as the script opened, and the drawer sat under the rows (the user's report,
  2026-12-13, the second time; tests: "with a side panel open from the start"). Not the drawer's own place (stuck
  to the bottom, sticky moves it up, so a page that grew would keep its room) and not `html.scrollHeight` (never less
  than the window, so a page that shrank would get none). It relies on `body { margin: 0 }` and nothing after the
  drawer in its column (Editor drops `main`'s bottom padding when there is a timeline).
- Never measured while the screen is being made (AR-10d): a read of the page's height then made the browser lay
  out the whole script before it was finished, twice on opening the long script. The ResizeObserver's first call,
  after the browser's own layout, is the first measure; it comes before the first frame is drawn.
- Re-measured when the body, the column or the drawer change size (rows, folding, the slide open) and on window resize; changing
  `--pin` doesn't change the page's height less the room, so it settles at once.

# `src/lib/reveal.ts`

`reveal(el, block = 'center', smooth = true)` brings an element into view and checks it got there. Rows far from
the screen have a guessed height (CR-10, `lib/rowwindow.md`), so a plain `scrollIntoView` aimed at a far row can end
somewhere else once the rows on the way are drawn. After the scroll ends (`scrollend`, or 1.2 s), `inView` looks
again for about a second (30 looks two frames apart, stopping after three in view in a row), and longer, up to 90
looks, while rows near the view are still waiting to be drawn (`drawing()`, lib/rowwindow); whenever the element is
not between the top bar and the timeline's drawer, or has moved more than 40 px from where it was brought, it scrolls
there again without the glide, up to three times. `inView(el)` is exported for the callers' "only when not already in view" checks.

- **Used by:** Find, Write (flag ‹ ›, showRow), Editor (jumps from Approve's list and the Assets tab),
  `lib/followrow.ts`, `lib/visitmarks.svelte.ts`. **Tests:** `tests/e2e/longscript.spec.ts`.

## Rules and pitfalls

- A jump to a row in the script goes through `reveal`, never a bare `scrollIntoView`: the bare one misses far rows
  now and then, under load more often (the longscript Find test failed 1 run in 3 before this).
- Rows near the place are drawn a frame or more after it is reached, later on a busy computer: one look right after
  the scroll was not enough under load.
- Only one reveal checks at a time: a newer one, or the wheel, a touch or a press of yours, stops the older one's
  re-scrolls, so playback's follow (which reveals row after row) and your own scrolling are never fought.
- `scrollIntoView` inside a box (the side panel's lists) doesn't need this: those boxes hold no far rows.
- "In view" is not enough (KP-54): rows drawn above after the three looks pushed Find's row from the middle to just
  below the top bar, under the Find bar; once Find closed it sat under the top bar, and a click there scrolled it to
  the window's bottom. So the watch lasts until nothing near is waiting to be drawn, and a drift of over 40 px counts
  as out of place (longscript.spec "Find reaches a far row" failed 1 in 40 before, 0 in 80 after).

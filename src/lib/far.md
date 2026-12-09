# `src/lib/far.ts`

Rows far from the screen are skipped when the page is drawn (CR-4). `{@attach far}` on a row watches it with one
shared IntersectionObserver and marks it `far` while it is more than 1,500 px above or below the window. The row's own
CSS gives a far row `content-visibility: auto` and `contain-intrinsic-size: auto 180px`: the browser skips drawing it
and keeps the height it was last drawn at (180 px until it has been drawn once).

- **Used by:** `screens/WriteRow.svelte`. **Tests:** `tests/e2e/longscript.spec.ts`.

## Rules and pitfalls

- Only far rows are contained. A first try put `content-visibility: auto` on every row and lifted it on hover and
  focus (paint containment clips a window opened from the row): moving the mouse onto a row changed its neighbours'
  containment and moved buttons under the pointer, so clicks missed. Marks now change only off screen.
- A far row is still in the page: Find, `scrollIntoView`, Playwright's locators and the tests' `getByLabel` reach it.
  Its guessed height is wrong until it is drawn, so a place is kept by the row, not the pixel (`lib/tabplace.ts`).
  A jump to a row goes through `reveal` (`lib/reveal.ts`), which checks it landed and scrolls again if not.
- The class is set on the element directly, not through Svelte state, so marking 300 rows costs no re-render. Keep
  the row's `class="…"` attribute static (`class:` directives only), or Svelte rewriting it would drop the mark.

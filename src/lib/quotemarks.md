# `src/lib/quotemarks.ts`

Quoted words marked with CSS highlights: the open comments' in Write (RV-13) and Review (`comment`, `comment-on` for
the card being read, `suggestion` in Review), and Review's drafts (RV-32: `comment-draft`, `draft`). Kept per field
so that typing doesn't find every quote again on every key (PF-5). Each screen says where a field's drawn text is and
which highlight a quote goes in (`look`); `quotesOf` turns comments into the words to mark.

- **Used by:** `screens/Write.svelte` (one for comments, one for Past lessons' words with a finder of its own, `find`,
  lib/notemarks.svelte.md), `screens/Review.svelte` (one for comments, one for drafts; AR-1).
  **Tests:** `tests/e2e/comments.spec.ts` (quotes marked; typing redoes only the field typed in),
  `longreview.spec.ts` (a key in the comment box and a card picked keep the marks; a row drawn late is marked).

## Rules and pitfalls

- Where two marks in different highlights share words (ME-2: two people's colours, lib/markcolours.md), `paint` cuts
  the lower `rank` away from the higher's words (newest comment, the one being read above all), since the browser
  would draw whichever highlight was set first. Highlights a paint no longer uses are taken away, and `stop()` takes
  away every one it set, the people's colours too.
- `under(cell, x, y)` is the quotes under the mouse (RV-29): it makes a Range for the moment, since a StaticRange
  has no place on the page.

- `now()` when the comments, the columns drawn or the rows' order change; `soon()` when a quoted field's text changes
  (after a 0.4 s pause) and `soon(100)` when quoted rows were drawn as they came near the screen (lib/rowwindow.md:
  a far row has no text to mark, so without it its quote stayed unmarked until the comments next changed); `paint()` when only the card being read changes; `stop()` when Write goes.
- A field's marks are reused only while its `.shown` element, its first node and its text are all unchanged. The
  formatted text is `{@html}`, so a change puts in new nodes and the old marks would point at nodes no longer there.
- Marks are StaticRanges, not Ranges: the page keeps every live Range up to date on each change until the garbage
  collector takes it, and the speed check suspected old ones of slowing the switch to Review. A StaticRange in a highlight is drawn only while
  its nodes are still in the page. Tests read one's words through a Range (it has no `toString`).
- `stop()` drops a look still waiting for a pause: Review uses the same highlight names, and a late look from Write
  would put Write's marks over Review's.
- The row being typed in is focused, so its formatted text is hidden: waiting for the pause shows nothing stale.

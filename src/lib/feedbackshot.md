# `src/lib/feedbackshot.ts`

Feedback mode's picture (AP-48): `makePictures(el)` draws the clicked part and what is round it as two PNGs (words
covered, and not), with an orange outline, from the page itself (modern-screenshot, MIT, loaded when Feedback starts: `warmPictures`), so the browser asks nothing.

- **Used by:** `screens/Feedback.svelte`. **Tests:** `tests/e2e/feedback.spec.ts`.

## Rules and pitfalls

- What is drawn is `pictureRoot`: the widest parent no wider than the window and no taller than 480 px (a row, the
  top bar). Drawing the whole page was slow on a long script and too big for a canvas.
- It stops at a parent that doesn't hold the whole part: a part placed outside its parent (the timeline's preview sits
  above the drawer, `position: absolute`) isn't in that parent's picture, so the picture showed the fold bar with the
  outline off its edge (issue #247).
- A parent that doesn't hold the part is skipped, not the end: the comment bubble sticks out of its number cell by a
  few pixels, so the picture was of the bubble alone, not its row (issue #235).
- No `backgroundColor` for modern-screenshot: it paints over the drawn part's own background, so a chosen row's blue
  came out white (issue #235). The picture is laid instead on the colour behind it (`groundOf`: the first parent with
  a background, else white), so a cell of a tinted row keeps the tint round it too.
- The feedback panel, strip and outline (`data-feedback-ui`) are left out; the outline is drawn on afterwards.
- `font: false`: the app's fonts are the computer's own, so nothing is fetched.
- Both pictures come from one copy of the page (modern-screenshot's SVG), made when the part is picked; the covered
  one covers a copy of that copy. Cover only chooses between them: making a new one on each tick showed the page as it
  was by then, not as it was when picked (issue #244). One copy instead of two halved the work (AR-10a).
- A part taller than the window (such as the page beside the script) is drawn only where it shows:
  what is wholly above or below the window at the pick is copied as an empty box of its own size, the copy is moved
  up by the part above the window, and the picture is cut at the window's height (the user's pick, 2026-12-10).
  Drawing all of the 240-row script took 7.4 s (17.5 s slowed 4×) and was taller than a canvas allows. Something drawn
  outside a parent that is emptied (a menu placed absolutely) is left out with it.
- What is scrolled out of a box that scrolls (the comments beside the script) is emptied too, and modern-screenshot's
  `restoreScrollPosition` moves the box's insides to where it was scrolled to (issue #779). Never leave the unseen
  out instead of emptying it: what was below moved up, so the copy was laid out unlike the page and the outline,
  placed from the page, was drawn off the part (the timeline's drawer scrolled down: issues #846, #849, 2026-12-17).
  `restoreScrollPosition` alone copied every pasted screenshot in the panel: emptying keeps the copy small.
- Edge on Windows drew the comments panel blank (issue #779; not seen in Chromium here). A picture of a part with
  words that comes out one flat colour is drawn again once after 0.3 s, then fails ("couldn't be made") rather than
  attach a blank picture. Edge's own cause is unverified (docs/known-gaps.md).
- A web link can't carry a picture, so Feedback copies it to the clipboard for the person to paste into the issue.
- "feedback: picture" (AR-10) times each of the two pictures (`covered` true or false) from the pick until made. On the
  240-row script (`npm run speed:rest`, AR-10a): a row 0.28 s (0.8 s slowed 4×, was 1.2 s), the page beside the script
  0.7 s (3.5 s slowed, was 7.4 / 17.5 s). AR-10's first reading clicked a row above the window, so it drew the page.
- modern-screenshot's time is reading every computed style of every node it copies (about 500 a node): fewer nodes
  is the big saving. A short list of styles (`includeStyleProperties`) would be faster but risks the looks: not used.

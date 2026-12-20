# `src/lib/tourdemo.ts`

What a tour card's gesture demo shows (TR-2): `planDemo(demo, part)` measures the page as it is now and gives a
`Scene`: where the ghost pointer comes from, presses and ends, what is carried (a copy), and what the card keeps
clear of. `screens/TourDemo.svelte` draws and moves it. The gestures are `DEMOS` in `lib/tour.ts`: select, hold,
drag and wheel.

- **Used by:** `screens/TourDemo.svelte`. **Tests:** `tests/e2e/tour.spec.ts`, `tests/unit/tour.test.ts` (a card
  naming a demo that isn't one fails, and so does a gesture no card uses).

## Rules and pitfalls

- TR-5: menu reads the first row's actions through `thingAt` (lib/acts.ts), as the real ⋯ does, and draws names and
  keys only; nothing in the list is run. fold returns the page's own button; TourDemo.svelte presses and undoes it.

- A new gesture: its name in `DEMOS` (lib/tour.ts), its function in `PLANS` here (the types fail without), and a
  card that asks for it. It only reads the page (`getBoundingClientRect`, a `Range` for words): it never selects,
  focuses, scrolls or changes anything.
- A copy (`copyOf`) loses every mark the page finds its parts by (`MARKS`: `data-row`, `data-tour`, ids, labels), or
  the app's look-ups and the tests' would find two of a row. It keeps `data-hide`, so the script's words in a copy
  are covered in Feedback's picture like the real ones. A canvas is copied empty, so its picture is drawn over.
- A row's copy is given its width and its columns as they are drawn now: outside the table its `minmax` columns
  came out a few pixels off.
- select picks words that show: a tall row's first line sits under the column heads, which stay up over the page,
  and the mark was drawn over the heads. `shows` asks what is at a place, looking through the tour's own layer.
- drag wants another Images & files cell on screen (`seen`: under the top bar, over the timeline's drawer); wheel's
  window is the drawer itself, which lies inside that bottom padding, so it is only cut to the window.
- wheel stretches the tracks' copy sideways (`scaleX`), as the mock-up did: a picture of zooming, not the real
  zoom's new layout.

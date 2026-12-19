# `src/screens/TourDemo.svelte`

A tour card's gesture, acted out (TR-2, mock-up https://claude.ai/artifact/4pdgdXbPnaHw7Xdvd58nB7, the user's pick A):
a ghost pointer comes in, presses and moves, on a copy drawn over the page. It plays once by itself when the card
opens, and the card's ↻ Again plays it once more. What each gesture shows is measured by `lib/tourdemo.ts`.

- **Used by:** `screens/Tour.svelte`, for a card whose `tourStep` line says `demo: '…'`.
  **Tests:** `tests/e2e/tour.spec.ts` (each gesture, with motion and with reduced motion), `tests/e2e/meet.spec.ts`.
- **Tour:** none (it is drawn by the tour).

## Rules and pitfalls

- TR-5: fold is the one demo that acts on the page: it clicks the page's own ‹ and `unfold` clicks its › when the
  demo ends or plays again (the effect's clean-up). It isn't played again as its part moves (folding moves it, and
  it would loop). The ⋯ menu is a drawing with menu.css's classes, not the Bits UI menu: an open one takes the
  pointer from the whole page (`pointer-events: none` on body), and the card's buttons with it.
- The dropped file's chip is made in lib/tourdemo.ts, so its style is `:global(.dropped)` under `.demo`.

- It never touches the script or the page's own parts: no selection is made, no row or file moved, no zoom changed.
  Everything is drawn in the tour's layer, `inert` and hidden from screen readers; tour.spec holds the page to be as
  it was after a demo, played twice.
- With reduced motion (`prefersReducedMotion`, svelte/motion) there is no pointer, no ↻ Again and nothing moves: the
  gesture's end is drawn at once and stays (the user's pick). The moves are Svelte's own `Tween` and `fade`
  (the user's pick: no library); a `Tween` set with `duration: 0` lands at once, so both ways run the same code.
- `run` is the latest play: one that wakes after a newer one started (↻ Again, the part moved, the card left) stops.
  A `Tween` that is set again never settles its first promise, so a play waiting on it simply never goes on.
- It starts over when its part moves (`moved`, the ring's box from Tour.svelte): a picture coming in above the row
  would leave the copy beside the place it was made for.
- The scene is measured at once, before the pointer comes, so the card moves clear of it straight away (the `.keep`
  box is `data-tour-avoid`, Tour.md), and again when it plays.
- A picture that comes into the part after its copy was made (the timeline's stills, just unfolded, with reduced
  motion: the copy showed black blocks) is copied once the gesture has ended; a copy is never swapped mid-move.
- The page hasn't what a gesture needs (no second row on screen for a dragged file): there is no scene, and the card
  is words only. tour.spec plays all four on the example, so a part renamed away from its demo fails there.

# `src/lib/splatview.ts`

A Gaussian splat's camera view (GS-1): turned round the point it looks at, tilted over it, and so far away, written
in the splat's edit on its Files line as `view turn 34° tilt 18° away 5.2 at 0 1 0` (lib/clipedit.ts reads and
writes the part). Its maths: where the camera stands (`eye`), the view a splat opens with (`firstView`), a drag
(`dragged`) and a step nearer or further (`zoomed`).

- **Used by:** `lib/clipedit.ts`, `lib/splat.ts`, `lib/splatsmall.svelte.ts`, `screens/EditSplat.svelte`,
  `SplatStill.svelte`, `SplatShot.svelte`. **Tests:** `tests/unit/splatview.test.ts`, `tests/e2e/splat.spec.ts`.

## Rules and pitfalls

- Plain TypeScript, no three.js: the line's reader, e2e specs and unit tests import it. three.js and Spark only come
  with lib/splat.ts.
- A view is tidied before it is kept or written (`tidyView`): the turn over -180° up to 180°, the tilt within 89°
  (straight over the top the camera's "up" is lost), the point to 3 places, the distance to 3 places (4 figures for
  a tiny splat), so a view read back is the same view (`sameView` compares the words).
- No commas in the words: the edit's parts are split on commas.
- The camera's field of view is 50° up and down (`FOV`), the mock-up's; a new picture shape (upright) keeps it.
- GS-2: `viewBetween` is where a move is part way (eased in and out as the mock-up, the turn the short way round,
  the distance by ratio so a push in slows as it nears); `MOVES` are the mock-up's ready-made moves, each an end
  view made from the start view (Turn around it: a quarter turn; Push in: 0.55 of the way; Rise over it: 40° up).
- GS-4: `upright` is the views' frame in quarter turns (x, then y, then z), kept as exact whole-number matrices and
  written in the fewest turns (`turnedOver`); `eye` and `upOf` turn the camera's place and up by it. One frame for the
  start and end views: written once as its own edit part (lib/clipedit.ts), never in `viewText`, so a copy from before
  GS-4 still reads the views (review: inside a view's words, an old copy dropped the view and the move). The buttons
  turn about the file axis nearest the screen's line (`overOnScreen`): about the file's fixed axes, Tip forward
  rolled the splat once the camera had turned (review).

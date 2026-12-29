# `src/lib/tour.ts`

The guided tour in the example (AP-34, board 53): the steps of each tab's tour (declared by the screens, TR-1), the "Your turn" words, and
what this browser remembers: which tabs' tours were seen, and whether Take the tour was pressed (`tour-taken`).

- **Used by:** `screens/Tour.svelte`. **Tests:** `tests/e2e/tour.spec.ts`, `tests/e2e/meet.spec.ts`, `tests/unit/tour.test.ts`.

## Rules and pitfalls

- The tour has three parts, one per small example (BX-24c, Kiva 2026-12-29): `PARTS` names them by the script's folder,
  and the list shows each one's words under its title. A card with `on: 2` or `on: 3` is that part's; without `on` it is
  Part 1's. Any other script of the example (the big example's episode) plays Parts 1 and 2 together. `TOURED` says
  which tabs have cards in each part: `tour.test.ts` fails if a new card makes it wrong. Take the tour on a tab the
  part has no cards for starts the part on Write. Each is remembered as seen apart (`write-2`, `write-0` for the big example's).
- Part 3 is on a locked script (review of BX-24c): its last card doesn't offer Meet the helpers, whose signs (grips,
  pencils, keys) a locked script doesn't draw; and once unpublished, the cards about the lock are left out from the start.
- The tour is made of what the screens declare (TR-1; the user, 2026-12-11: "adaptive to the features themselves
  rather than hardcoded"). A screen's cards are in its module script, beside the part they ring:
  `tourStep('write', 30, { target: 'files', title: '…', text: '…' });`, with `data-tour="files"` on the part in the
  same file. The first word is the tab (or `'helpers'`), the number its place in that tab's tour (in tens: a new
  card takes a number between two). There is no list to keep: a new feature adds its line, one that goes takes its
  card with it, one not on the page when its card comes is left out.
- Each call is one plain line (no variable, nothing imported in it): `tests/toursteps.ts` reads the lines from the
  files, since a test can't load a screen, and `tour.test.ts` fails a call it can't read, two cards with one number,
  and a card whose part (its `data-tour` mark, or its sign's class) is not in the same file.
- Every screen says whether it is in the tour (the user's pick, 2026-12-12): its note has a `- **Tour:**` line,
  "none." or its cards, and `tour.test.ts` fails a screen without one, or one that says "none" and declares a card.
- A card is declared when its screen's file is loaded, not when the part is drawn, so the count is right from the
  first card (a part read late, such as who was here, is waited for when its card comes). A screen fetched later
  (ActMenu) adds its card when it arrives: the lists are read when a tour starts.

- A card that explains a gesture can show it (TR-2): `demo: 'select' | 'hold' | 'drag' | 'wheel'` in its line, and a
  ghost pointer acts it out on a copy over the page (screens/TourDemo.md, lib/tourdemo.md). The gestures are `DEMOS`;
  `tour.test.ts` fails a card naming one that isn't there. A card without `demo` is as before.

- No tour plays by itself on a first visit (KP-114, Kiva 2026-12-23): the welcome beside it already offers Take the
  tour, and three things popped up in the first minute. Take the tour marks it taken (`tourTaken`), so each tab not
  seen yet then plays once by itself as it opens; on the welcome (`tourAfresh`) it also forgets the tabs seen, as on
  a first visit. Skip tour takes that back. The welcome can be clicked before any script is open, where no tour's screen is there to be told.
- A step points at a part of the page by its `data-tour="…"` mark, never by a class or text. When a feature in the
  tour changes, moves or goes, change its step and its mark: `tour.spec.ts` plays every tour and fails when a
  step's part is gone or off screen.
- Keep each step to one sentence or two, and each tab to a handful: the user asked for a fast tour.
- Write may have 10 cards (8 agreed on board 66, AP-47; the ? menu and Feedback mode added by AP-53, issue #202);
  other tabs keep to 3 to 7.
- A step with `unfold: true` (the timeline's, in Write and Review) opens the timeline's drawer: Tour.svelte sends a
  `tour-drawer` event (true on the step, false on leaving it or ending the tour) and Timeline.svelte folds it again
  only if the tour opened it, never touching `timeline-open`. The step is measured 0.2 s later, once it has slid open.
- A step with `show` (AP-53, issue #202) sets `feedback.tour` (lib/help.svelte.ts) for the step only: 'menu' holds
  the ? menu open (HelpMenu.svelte; the list is `data-tour-with="help"`, so the ring covers it), 'feedback' draws
  Feedback mode's strip and outline, inert (Feedback.svelte); 'play' (TR-5) plays the script, sound off
  (lib/playing.svelte.ts). Its part is drawn only once shown, so such a step is
  never left out for a missing part at the start.
- Feedback mode's step (issue #328, board 92) rings the orange outline itself (`data-tour="feedback"`), so the
  outlined row is lit, not dimmed; the outline sits under the tour (z-index 29) so the card is always on top, and the
  tour's blue ring is left off. The card stays above the strip (`data-tour-clear`), placed below or above the row.
- `show()` waits (the drawer sliding, the menu being drawn): a newer show, or finishing, makes a waiting one stop when
  it wakes. Without that, arrow keys pressed fast past the timeline's step ringed the timeline on a later step.
- The helpers part (HP-9) is the cards declared for `'helpers'`: one step per helper, shown only for the helpers that are on, on Write. A step
  rings the helper's own sign (`sign`, a selector) where it has one on Write, else a marked part (`target`: the
  Images & files cell for "Drop here", History's tab for joining). A new helper with a sign gets a card (`tourStep('helpers', …)`, in the screen that draws its sign)
  as well as in lib/intros.ts: `tour.test.ts` fails without. The words are the mock-up's, agreed by the user.

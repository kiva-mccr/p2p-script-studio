# `src/screens/Intro.svelte`

A helper's first-time intro (HP-8, the user's pick): the first time a helper's sign is on screen, the sign is ringed,
a small card says what it means ("Helper · shown once", a title, a line, "Turn this helper off…" and "Got it"), and a
pointer glides to the sign and taps. One for the whole app, in `App.svelte`; the signs and words are lib/intros.md.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/intro.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It never blocks: no backdrop, no focus taken. It goes on "Got it", when the gesture is done (`helpers.did`, set
  where Learning mode counts a use), or when the helper is switched off.
- Once per person: the helper is met (`helpers.meet`, `helpers-met`, this browser's own) the moment its card shows.
  The tests start with every helper met (playwright.config.ts); a spec with its own storage adds the list.
- One at a time, and one per opening (`spent`, cleared when another script or the list opens): the next helper
  waits, so a new person is not walked through a second tour.
- It waits its turn: nothing shows beside the welcome, a tour, a window, an open menu or Feedback mode (`busy`).
  One showing when a tour begins goes at once (it showed over the tour's card and its signs, meet.spec, 2026-12-11).
- No library (driver.js and Shepherd were the candidates): they are built round a sequence of blocking steps with
  an overlay, and this is one ring and one card that must not block; the app's own tour is the same few lines.
- The signs are looked for every 700 ms, and only while a helper that is on has yet to be met: once all are met
  nothing runs. A sign inside Settings' pictures (`.pic`) never counts.
- The card leaves with its sign (KP-113, Kiva 2026-12-23; it stayed, over the Export page's list too), 1.5 s after
  the sign went (gone, off screen or hidden: the ⋯ leaves with the pointer on its way to the card), and never while
  the pointer is on the card, so "Got it" can still be reached.
- It waits for a still moment (KP-114): no card while the pointer moved or a key was pressed in the last 1.5 s
  (`stirred`, read on the capture phase so a handler that stops the event can't hide it).
- "Turn this helper off…" asks the open screen's Settings (`settingsAsk`, lib/help.svelte.ts: Header, List) to open
  at Helpers with the helper lit (screens/HelperSettings.md).
- The pointer only shows where the gesture starts; the mock-up's small plays (a menu opening, a block widening) are
  not built.
- A card with `choose` (lib/intros.ts; `replies-ask`, CM-5) asks instead of telling: its buttons set a choice
  (`choices`) and close it, with no "Turn this helper off…" or "Got it". The current value's button is dark.

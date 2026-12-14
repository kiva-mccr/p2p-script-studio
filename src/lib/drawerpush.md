# `src/lib/drawerpush.ts`

A push past the bottom of the page (SB-5, board 77) for the timeline's drawer: `watchPushes` listens to wheels, keys
and touches that move the page and tells its caller each one's direction and whether it is a push past the bottom.
Split out of `Timeline.svelte` (CU-1), which decides what a push does (unfold, or fold again if a push opened it).

- **Used by:** `screens/Timeline.svelte`. **Tests:** `tests/e2e/timeline.spec.ts` (the drawer's scroll tests).

## Rules and pitfalls

- Nothing counts while a window is open (`pageHeld`, lib/held.md, PW-1): the page behind can't move, and a wheel past
  the end of a window's list used to unfold the drawer behind it.
- Only a push that started once the page had been at the bottom a moment (200 ms) counts; reaching the bottom alone
  never does, so the page's height changing as the drawer opens can't make it flicker. Wheel events are passive, so
  the one that scrolls to the bottom can arrive after that scroll; a flick's momentum is the same push.
- A wheel in the side panel (`aside`) is that panel's own scrolling, and keys in a text box or on a button are theirs.
- Returns the function that stops listening: call it from the `$effect`'s clean-up.

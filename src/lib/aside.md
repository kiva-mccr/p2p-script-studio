# `src/lib/aside.ts`

`aside(shown)`, an attachment that keeps a screen alive while another tab is shown (TS-1, Kiva 2026-12-10: "the
transitions and resets between different screens don't feel completely smooth"). While not shown, everything inside
the element is moved out of the page into a fragment; shown again, it is put back. Coming back to Write then draws
nothing again: slowed 4×, Write was rebuilt in about 0.6 s, froze for up to 0.65 s, then jumped 3 to 9 times while
its rows' heights settled.

- **Used by:** `screens/Editor.svelte` (Write). **Tests:** `tests/e2e/tabswitch.spec.ts`.

## Rules and pitfalls

- Out of the page, not `display: none`: hidden rows would still be found by `document.querySelector`, by tests'
  labels, and would measure 0 px.
- A screen put aside still runs (its effects, the 5 s check's changes reach it): anything it does on the window
  must check `shown` (Write's Ctrl+Z and Ctrl+F, following the player, the spoken word, its quote highlights, which
  Review shares by name). Its row window is paused (`pause` in lib/nearwindow.svelte.ts), or the observer would see
  every row leave and make them boxes of 0 px.
- What two screens would both do at once is left out while aside: Write's timeline is not drawn (Review has its own).
- Sound and video inside are paused when it is put aside.
- Svelte removes the wrapper itself when the screen ends; the clean-up then only puts the nodes back into the
  removed wrapper.

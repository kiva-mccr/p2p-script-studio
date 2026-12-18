# `src/screens/WikiWindow.svelte`

The wiki from the script list (AP-69): the Wiki button opens the same `Wiki.svelte` in a wide window over the list.

- **Used by:** `List.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`, `cover.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Esc closes it, except while typing in a box (a page being edited).
- One size, list and page alike (KP-86, Kiva's pick A 2026-12-18): `.body` is the screen's height less the window's gap
  (48 px each side) and title bar (61 px), scrolling inside. Sized to its content it grew at each step of a page being
  read and drawn and shrank on going back. A new gap or title bar size changes that sum (wiki.spec "keeps one size"
  checks the dimmed page has nothing to scroll).

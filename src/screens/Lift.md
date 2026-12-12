# `src/screens/Lift.svelte`, `src/screens/SortBlock.svelte`

Lifting and carrying (AR-7c, the user's picks 2C, 3B and 8C): everything inside it can be picked up and put down. A
grip (`.grip`) lifts as soon as it moves; anywhere else a press must rest 450 ms while a ring fills (`HOLD`), and a
file also lifts when simply dragged off, as it always did. The carrying itself is dnd-kit (`@dnd-kit/dom`,
`@dnd-kit/collision`, 0.5.3, MIT, the user's pick over our own pointer code): making room, scrolling
the page at its edges, Esc to call it off, and the glide home. Since AR-7e it is fetched a moment after the start
(lib/carrylib.md), not part of it, and used without its Svelte adapter.

`SortBlock.svelte` (beside this note) is one thing in a list that can be carried to another place in it: it draws
nothing and hands `place` to whichever element is the thing.

- **Used by:** `screens/Write.svelte` (rows, sections, and the files in `FilesCell.svelte`), `screens/Planning.svelte` (the side panels' tabs, DK-1), `screens/GripPicture.svelte`, `screens/HoldPicture.svelte`.
  **Tests:** `tests/e2e/lift.spec.ts`, `tests/e2e/shared.spec.ts`, `tests/e2e/settings.spec.ts`,
  `tests/unit/lift.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- **The library comes late (AR-7e).** Lift fetches it (`loadLib`, lib/lift.svelte.ts) on the first pointer move or in
  the first quiet moment, makes its manager then, and hands `{ lib, manager }` (a `Carrier`, null before) to its
  children and, through `handsOf()`, to things deeper in (a SortBlock, a file in FilesCell). A thing to carry is made
  in an attachment that reads the carrier, so it is made when the carrier comes; until then it does nothing, and the
  page looks the same (a file's grip shows from the start).
- A press made before the library came, still held when it comes, is pressed again (a made-up `pointerdown` on the
  same element) once the things are made, so that first carry still happens. It goes only to a thing this Lift
  carries and is stopped at the outermost one, so window listeners (a menu closing on a press outside) hear it once;
  only listeners in the capture phase (quiet, the sensors) hear it twice.
- A fetch that fails (a tab left open across a deploy: the old file is gone) leaves the page working and nothing
  lifting. It is asked for again at the next pointer move, but Chromium may keep the failure (CI's does), so a tab
  left open across a deploy carries nothing until reloaded: the failed fetch is a `vite:preloadError`, so KP-11a's
  check offers the reload to the new version (lib/newversion). The keys still move rows (Alt+↑, Alt+↓).
- What the Svelte adapter did is here and in SortBlock now, as it did it: the manager waits for Svelte to draw after
  `dragover` and `dragend` (`renderer`), a SortBlock leaves out the library's own reordering
  (`OptimisticSortingPlugin`: it moves elements under Svelte's list), and `carried` follows the library's
  `isDragSource` through its `effect`.

- **The library's styles are in `src/lift.css`, not added by the library.** It would put them in a `<style>` tag, which
  the Content Security Policy refuses (lib/csp.md; the policy is the user's settled decision and is also sent by
  Cloudflare). So the injector is given nowhere to put them (`roots` is an empty set) and lift.css holds the same
  rules; `tests/unit/lift.test.ts` fails when the library's copy changes. Its cursor and no-selection rules are the
  `.carrying` class on `<html>`. Every e2e test fails on a refused style (tests/e2e/base.ts), so a missed one shows.
- The manager is made here with only AutoScroller and Feedback. Left out on purpose: Accessibility (it makes every row
  a `role="button"` with a tab stop and "draggable" spoken on each) and the keyboard sensor (it takes Space and Enter
  on the thing). The keys that move a row are the app's own: Alt+↑, Alt+↓ and the menu's Move up and Move down.
- A press never lifts from a text box, a form, a film's controls, or a window opened from the thing (EditClip inside a
  file). A row is also not lifted from its buttons, its links, or its Dialogue and On screen cells (the user's pick:
  a hold there is for the words). A window the whole Lift sits in (Settings) is not such a window.
- A thing inside a thing (a file in a row): the inner one takes the press, the library marks the event, and the row
  leaves it alone. Where the file refuses (its × button), the row refuses too, because it is a button.
- What is under the carried thing is decided by the pointer alone (`pointerIntersection`), never by its box: a big
  picture held above the rows still overlaps them, and would not count as out.
- The carried thing goes to the browser's top layer (a popover, the library's way), above everything, so the ring and
  the bin are popovers too, opened after it. The pointer is followed in the capture phase: the library stops the
  moves it handles.
- While it is carried the library keeps the thing's place with a hidden copy of it (`data-dnd-placeholder`): for that
  moment the page has two elements with the row's `data-row`. Tests leave the copy out
  (`:not([data-dnd-placeholder])`); the app's own look-ups find the real one first.
- A file's own tools (×, the pencil, the credit) are buttons to press, never handles: only its picture, its name and
  its grip lift it. A slow press that slipped on × used to start a carry and swallow the click (fresh-eyes review).
- `scrolls={false}` leaves the AutoScroller out (the side panels' tabs sit at the window's top edge, and carrying
  one sideways must not scroll the script).
- Lift makes the manager, so Lift destroys it when it goes (the provider only destroys one it made itself).
- "Hold to move" beside the ring (HP-4, the `row-hold` helper): only for a thing of type `row` (a row or a section), never a file. It is a
  popover like the ring, shown after the same 120 ms, to the ring's right, or its left within 150 px of the window's right edge. `hint` lets
  HoldPicture say it or not whatever the switch says; Write leaves it out, so the helper decides.
- A second carry can't start until the first has glided home (about a quarter of a second).
- The red bin (a file carried outside everything that takes it; letting go removes it, with Undo) is the user's pick
  (2026-12-11, over a cross or the words "Take off row 1", which it still says to a screen reader).
- Rows only make room when the pointer is over another row, and the page scrolls when a thing is carried near its top
  or bottom edge: in a test, measure the target before lifting and keep away from the edges.

# `src/screens/SideDock.svelte`

One side of the script (DK-1, lib/docks.svelte.md): open, a 380 px panel with its tabs (Planning · Comments · Wiki,
those docked on this side), ⤢ to grow it to the middle and ‹ or › to fold it; folded, its tabs on the window's edge.
What a tab shows comes from `Planning.svelte` (`body`), which draws one of these for each side.

- **Used by:** `Planning.svelte`. **Tests:** `tests/e2e/docks.spec.ts`, `tests/e2e/layers.spec.ts`, and every test of the panel
  (`planning.spec.ts`, `comments.spec.ts`, `wiki.spec.ts`).
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- A tab moves two ways, both through `docks.move` (it takes on the state of the side it lands on, DK-2): carried (a dnd-kit `Draggable` of type `tab` in Planning's `Lift`;
  dragged off it lifts at once, or after the hold) and "Move to the left / right side" on its right-click menu
  (`acts`), which is also the keyboard's way (the menu key).
- A tab has no ⋯ (`data-dots="off"`): on a 34 px tab it would sit over the next tab.
- Both sides are drawn after `<main>`; the left one comes first by `order: -1`, so `.page > aside` still finds them
  (lib/fullwidth.md, followrow). Its class is `left` or `right`.
- Grown (`wide`), a side is half of `.page` wide and reaches over the script from its 380 px place by a negative
  margin: the script never moves. One grown on each side meet in the middle. Over the timeline's drawer (z 5).
- The left side is the right one mirrored: tabs by the script, buttons by the window's edge.
- Its height is set from where it starts (`fit`), so the bottom line shows below the top bar too; it sticks under
  the top bar (`--bar-h`, UX-4).
- Its name (`aria-label`) and Close are the tab's: "Planning" / "Close planning". The wide button is "Open the wiki
  wide" / "Narrow the wiki", and the same for planning and comments.
- `count` null: the comments aren't read yet; the tab shows a spinner and the edge tab is named "Open comments,
  still reading them" (AP-75).
- Moving a tab to the other side makes its content again (the Comments list, the wiki's page). A reply or edit
  being typed in a comment card comes back (DK-3, lib/typed.md); the plan is kept by Planning.svelte, which stays.
- Four tabs (with Plugins, PL-1a) get narrower padding (`.many`), so the tabs and the two buttons still fit 380 px.
- A window opened from inside the panel (the wiki's Reuse a file…, Build a calculator…, WK-1) is drawn at the page's
  top level (lib/tobody.md, LY-1), so the panel no longer lifts itself for it (`aside:has(dialog)` is gone): the
  sticky `aside` is a layer of its own, and Write's sticky column heads were drawn over the window's title (2026-12-13).
- Each side's box (open panel or folded tabs) is measured by `docked.track(side)` (lib/docked.svelte.md), so the big
  preview keeps clear of it (LY-1).

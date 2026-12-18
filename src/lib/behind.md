# `src/lib/behind.ts`

`behind`: what a modal dialog would do, for Window.svelte's `<dialog open>` (IM-4; Window.md says why it isn't
`showModal()`). While the window is open the page behind is `inert`, so Tab stays in the window; the window takes the
focus; closing gives the focus back to what opened it.

- **Used by:** `screens/Window.svelte`. **Tests:** `tests/e2e/windowkeys.spec.ts`.

## Rules and pitfalls

- Inert are the page's top-level parts (children of `#app` and of `body`) at the moment it opens, and any part added
  to `#app` while it is open (a toast). Parts that serve whatever is on top stay live: Feedback's
  (`data-feedback-ui`) and the ⋯ button (`data-over-windows`, ActMenu). A new overlay used from inside windows gets
  `data-over-windows`, or it can't be clicked there (settings.spec's Helpers pictures).
- Only what this window made inert is undone when it closes, so a window opened over a window leaves the first one
  inert until it closes too.
- The focus goes to the window's box, not its first field: a field holding the focus took Edit clip's keys (I, O, the
  arrows; clipedit.spec). A window that focuses a part itself (Settings' Done, a name box) keeps it.
- Opened from a menu item, the item is gone at close: the focus goes back to the menu's button, the one that was
  `aria-expanded="true"` at the click. Only the menu's own (`buttonOf`: the nearest one beside the clicked
  `[role="menu"]` or `.menu`, never past `#app`): any open thing on the page took it before, often the timeline's bar,
  and Enter then folded the drawer (KP-63). The right-click menu has no button: the focus goes nowhere.

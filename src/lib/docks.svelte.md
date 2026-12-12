# `src/lib/docks.svelte.ts`

The side panels as tabs that dock left or right (DK-1, the user's ask, 2026-12-11; mock-up
https://claude.ai/artifact/XrZHQqoLkzz337eGDyxayy, option C). `Docks` keeps which side each of Planning, Comments and
Wiki is on, and for each side its tab, whether it is open, and whether it is grown to the middle. The Editor makes
one and opens a tab through `show`; `Planning.svelte` tells it the tabs there are now (`have`); `SideDock.svelte`
draws a side from it.

- **Used by:** `screens/Editor.svelte`, `screens/Planning.svelte`, `screens/SideDock.svelte`.
  **Tests:** `tests/unit/docks.test.ts`, `tests/e2e/docks.spec.ts`.

## Rules and pitfalls

- `read` takes the kept sides from the browser again: the Editor calls it when Settings changed one (AR-8b,
  lib/choices.svelte.md). Its own changes still go out through `remember`.
- Plugins (PL-1a) is a fourth tab, last in the order, there only in Write while a plugin that shows as a tab is
  added (screens/PluginTab.md).
- The order on either side, open or folded, is always Planning, Comments, Wiki (the user, 2026-12-11): `left` and
  `tabs` are filtered from `SIDE_TABS`, never appended to.
- Everything starts on the right, as before docking came, and the right side keeps its old keys (`planning-open`,
  `side-tab`); the rest are `side-left`, `side-left-open`, `side-left-tab`, `side-wide`. All are settings
  (lib/localsettings.ts). This browser's, never in the script.
- Widths are fixed (the user's pick over dragging an edge, which would add PaneForge): 380 px, or half the window
  when grown. No two panels stacked on one side: they share it as tabs.
- A side shows its own tab only if that tab is on it and there now (`showing`): Review has only Planning, a
  published script no Planning, so a side can be empty in one tab of the app and not in another. An empty side
  draws nothing and takes no room.
- A moved tab takes on the state of the side it lands on (DK-2, the user, 2026-12-11: "if you drag an open window
  over to a closed bar it should close too… and vice versa"): a folded side stays folded, an open side shows the
  tab, by drag or by the menu alike. A side with no tab yet opens; a tab put
  down on its own side changes nothing.
- `fold` also narrows a grown side; `show` never grows one.
- `both` (a panel open on each side) is what makes Write fold columns for now (lib/folds.md); one side open
  with the other folded to its edge is as it always was.
- `last` is the tab last asked for, so the tour's ring goes round the side it is on.

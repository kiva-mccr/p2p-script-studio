# `src/screens/PluginTab.svelte`

The side panel's Plugins tab (PL-1a): the agreed plugins that show as a tab, one at a time in a `PluginBox`; with more
than one, their names above to switch; "All plugins…" opens the Plugins window.

- **Used by:** `screens/Editor.svelte` (Planning's `plugins` snippet). **Tests:** `tests/e2e/plugins.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- One tab for all of them, named Plugins (not a tab per plugin): the side's tabs are a fixed, ordered list
  (lib/docks.svelte.md) and four already fill 380 px.
- The tab is there only in Write and only while a tab plugin is added (the Editor passes the snippet then).

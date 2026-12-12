# `src/screens/PluginWindow.svelte`

A plugin that says `"show": "window"` (PL-1a): its `PluginBox` in a wide `Window` over the page, for a tool that needs
room, such as a photo editor.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/plugins.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Closing it ends the app (PluginBox.md); Open in the Plugins window starts it again.

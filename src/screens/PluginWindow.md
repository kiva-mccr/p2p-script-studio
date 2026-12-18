# `src/screens/PluginWindow.svelte`

A plugin that says `"show": "window"` (PL-1a): its `PluginBox` in a wide `Window` over the page, for a tool that needs
room, such as a photo editor, with a full screen button beside its ✕.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/plugins.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Full screen (DR-1) is the whole window (marked `data-plugin-window`), done by the site; the box's iframe never gets
  `allow="fullscreen"`, so a plugin can't take the screen itself. Closing leaves full screen first. Esc is the
  browser's own while full screen, so the first Esc only comes back; a second closes the window as before.

- Closing it ends the app (PluginBox.md); Open in the Plugins window starts it again.

# `src/lib/plugged.svelte.ts`

The plugins this browser agreed to run for one folder (PL-1a, lib/plugins.md), and which are open: a `Plugged`, made
by the Editor. `agree` keeps a plugin's fingerprint with its name and where it shows; `remove` forgets it; `open`
shows it as its tab (`tab`, `shown`) or its window (`win`); `managing` is the Plugins window.

- **Used by:** `screens/Editor.svelte`, `Plugins.svelte`, `PluginBox.svelte`, `PluginTab.svelte`, `PluginWindow.svelte`.
  **Tests:** `tests/unit/plugins.test.ts`, `tests/e2e/plugins.spec.ts`.

## Rules and pitfalls

- Kept in localStorage as `plugins:<folder's name>`: it names a folder, so it is not a setting (lib/localsettings.md)
  and each browser agrees for itself. For IT lists the key (lib/forit.ts).
- The kept value is read back field by field: anything that isn't what `agree` wrote agrees to nothing.
- Agreement alone never runs a plugin: `PluginBox` reads the files again and runs them only when their fingerprint
  is the one agreed to.
- The name and tab-or-window are kept beside the mark so the side panel knows its Plugins tab on opening a script
  without reading plugins/ (nothing may slow opening).

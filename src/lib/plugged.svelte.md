# `src/lib/plugged.svelte.ts`

The plugins this browser agreed to run for one folder (PL-1a, lib/plugins.md), and which are open: a `Plugged`, made
by the Editor. `agree` keeps a plugin's fingerprint with its name and where it shows; `remove` forgets it; `open`
shows it as its tab (`tab`, `shown`) or its window (`win`); `managing` is the Plugins window.

- **Used by:** `screens/Editor.svelte`, `Plugins.svelte`, `PluginBox.svelte`, `PluginTab.svelte`, `PluginWindow.svelte`.
  **Tests:** `tests/unit/plugins.test.ts`, `tests/e2e/plugins.spec.ts`.

## Rules and pitfalls

- DR-3: `where` is the Editor's tab, which PluginBox tells the box with the app and with each handed file.
- DR-2: `handOver`'s `frame` (seconds on the script's clock) marks a hand-over as the preview's picture;
  `commenter` (the Editor's) puts what the plugin made of it in Review's new-comment box.
- Kept in localStorage as `plugins:<folder's name>`: it names a folder, so it is not a setting (lib/localsettings.md)
  and each browser agrees for itself. For IT lists the key (lib/forit.ts).
- The kept value is read back field by field: anything that isn't what `agree` wrote agrees to nothing.
- Agreement alone never runs a plugin: `PluginBox` reads the files again and runs them only when their fingerprint
  is the one agreed to.
- The name and tab-or-window are kept beside the mark so the side panel knows its Plugins tab on opening a script
  without reading plugins/ (nothing may slow opening).
- PL-1b: `handOver` (from a row's file › Open in …, `plugging.at` in FilesCell) keeps the one file handed (`hand`) and
  shows the plugin; `keeper` and `shower` are the Editor's (keeping a made file goes through its `keepFile`, which
  never writes over a file and refuses on a published script). A plugin can call neither: only buttons do.
- `plugging.at` is the open script's `Plugged`, for a part far from the Editor; null with no script open.
- PL-1c: `reader` and `suggester` are the Editor's (the open script's words; a checked suggestion written in the
  plugin's name). `suggestedBy`/`countSuggestion` count each plugin's suggestions while the script is open (own
  entries only, as `of`: a folder may be named `constructor`); the most is PluginBox's.
- WK-1: `newest` and `swapper` are the Editor's too, for a picture a wiki calculator made (screens/WikiMade.md): the
  wiki is far from the Editor and reaches the open script through `plugging.at`, as a row's file does. They hand a
  plugin nothing. The swap is `renameInRows` (lib/naming.md): Files lines and Timeline lines both.

# `src/lib/plugins.ts`

HTML plugins (PL-1a, docs/plugins.md; mock-up https://claude.ai/artifact/1nPUZViArmHsieKuD118q8): a tool someone else
wrote, kept as it was published in its own folder of `plugins/` beside the scripts, with a small `plugin.json` (name,
licence, source, tab or window, the app's file). This file lists that folder (`listPlugins`), checks a manifest
(`readManifest`), reads one plugin to run with its fingerprint (`loadPlugin`, `markOf`) and puts a new one in the
folder (`addPlugin`). What this browser agreed to is `lib/plugged.svelte.ts`; a plugin runs in `PluginBox.svelte`.

- **Used by:** `screens/Plugins.svelte`, `screens/PluginBox.svelte`, `lib/plugged.svelte.ts`.
  **Tests:** `tests/unit/plugins.test.ts`, `tests/e2e/plugins.spec.ts`.

## Rules and pitfalls

- The manifest is the folder's text, not ours: `readManifest` keeps only its five fields, each checked. `source` is
  http(s) or it is refused (it becomes a link); `app` is a plain `.html` name in the plugin's own folder (no `/`, `\`,
  `:` or leading dot), so it can't name a script or anything else in the folder.
- A plugin is one self-contained .html file: the locked box loads nothing, so an app that pulls a library from a CDN
  or its own .js/.css beside it won't run until it is bundled into one file.
- `markOf` is the SHA-256 of plugin.json and the app together: a change to either (a new licence, "window" for "tab",
  one byte of the app) is a different plugin, asked about again. The app is run from the same read the mark was
  made from (`Loaded`), never read a second time.
- Listing reads only the manifests; an app is read when it is asked about or run. Opening a script reads nothing here.
- `addPlugin` writes the app first and plugin.json last, into a folder that wasn't there (`freeName`): nothing in
  plugins/ is ever written over or deleted by the site. Remove only forgets this browser's agreement.
- PL-1b (2026-12-12): a row's file is handed in as if dropped, and the app's own Download comes back as an offer to
  save a new file (lib/plugged.svelte.md, screens/PluginBox.md, lib/sandbox.md). PL-1c (an adapter and Penpal
  messages: read the words, suggest) is not built yet.

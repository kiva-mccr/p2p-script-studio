# `src/screens/PluginBox.svelte`

One plugin running (PL-1a, lib/plugins.md): a line with its name and Remove, then its app in the locked box
(`public/sandbox.html`, lib/sandbox.md), filling the room its tab or window gives it.

- **Used by:** `screens/PluginTab.svelte`, `screens/PluginWindow.svelte`. **Tests:** `tests/e2e/plugins.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The frame is `sandbox="allow-scripts"` only; never `allow-same-origin`, `allow-downloads`, `allow-popups` or
  `allow-forms` (`rules.test.ts` holds the first).
- It runs only what was agreed to: the files are read again, and a fingerprint other than the agreed one shows "changed
  since you agreed" with Look at it again (which forgets the agreement and opens the Plugins window), never the app.
- Only messages from its own frame are read, and the app's HTML is posted each time the frame says it's ready (an app that reloads itself asks again; posting once left it blank). Nothing
  else a plugin posts is acted on (PL-1c adds the messages, each checked).
- Leaving its tab or closing its window ends the frame: the app starts again next time, and what it held is gone.
- The sealed app has no sandbox.html: a note instead.
- PL-1b, a file in: once the frame says `loaded`, the handed file (`plugged.hand`, for this plugin only) is posted to
  it, and again on a new hand-over or "Hand it over again". The app gets that one file's bytes and name, nothing else.
- PL-1b, a file out: a `download` message is only ever an offer. `caught` keeps it only if it is a string name and a
  Blob of 1 byte to 500 MB, keeps the newest alone, and takes the last part of the name (no path, no leading dots);
  nothing is written until the person presses Save as a new file, which goes through the Editor's `keepFile`
  (`addAsset`: a new name, never over a file). Any other message a plugin posts does nothing.

# `src/screens/Plugins.svelte`

The Plugins window (PL-1a, lib/plugins.md), from ⋯ in a script: the plugins in this folder's `plugins/` with their
licence, each to Add (its "Add …?" page first: licence, source, what a plugin can't do, Allow or Not now), Open or
Remove; folders that aren't a plugin say why; and an .html file dropped or chosen gets a short form (name, licence,
source, tab or window) and is put in the folder. A .zip (PL-3, lib/pluginzip.md) that names itself and its licence goes
straight to the "Add …?" page, read from the zip, and is written to the folder only on Allow; otherwise, or after
"Change the details", it gets the same form, filled in from the zip, with the app to run when it has several.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/plugins.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A manifest's words are untrusted: shown only as text (`{…}`), never `{@html}`; the source is a link only because
  `readManifest` let it through as http(s), opened with `rel="noopener noreferrer"`.
- Allow agrees to exactly what was read for the "Add …?" page (`asking`: its mark), not to whatever is in the folder
  a moment later.
- The "Add …?" page must stay true: it says only what the locked box really stops. It says what a plugin is handed (PL-1b: a file you
  choose) and that a harmful one could send that out. It does not promise that nothing
  can be sent out (lib/sandbox.md: WebRTC is not covered by the policy); it says to add only code you trust.
- PL-1c: the page lists what the plugin's `asks` are ("It asks to:") and names its adapter, and the caution adds "or
  the words it reads" when it asks for them. A plugin made with the form has no adapter and asks for nothing.
- A new plugin needs a name and a licence; the form's checks show in a `Notice`, never a browser bubble.
- The licence file's words show folded under the licence ("Read the licence", Kiva's pick), as text only.
- From the fresh-eyes review (PL-3): while a zip's Allow writes, Not now and Change the details are off, and Allow
  agrees only if the page was not left meanwhile (`asked`); a read-back that fails or differs clears the page (never
  an Allow for id ''), and the Add page shows `error`. A zip whose plugin.json can't run as it is opens the form.
- A zip's Allow agrees only to what the folder reads back with the mark that was shown; if it differs it asks again.
- Read `pending` into a local before clearing it in a click handler: a `{@const}` of it in the page is evaluated
  again before its block goes, and threw (seen in the e2e test).
- The sealed file has no sandbox.html: the window shows a note and nothing else (`__SEALED__`).

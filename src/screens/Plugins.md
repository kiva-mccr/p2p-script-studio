# `src/screens/Plugins.svelte`

The Plugins window (PL-1a, lib/plugins.md), from ⋯ in a script: the plugins in this folder's `plugins/` with their
licence, each to Add (its "Add …?" page first: licence, source, what a plugin can't do, Allow or Not now), Open or
Remove; folders that aren't a plugin say why; and an .html file dropped or chosen gets a short form (name, licence,
source, tab or window) and is put in the folder.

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
- The sealed file has no sandbox.html: the window shows a note and nothing else (`__SEALED__`).

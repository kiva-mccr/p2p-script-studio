# `src/lib/madefile.ts`

A file made in the locked box, as the site takes it (`madeFile`): a plugin's download (PL-1b), a calculator's download
or its picture (WK-1). One check for both, so neither grows a softer one.

- **Used by:** `screens/PluginBox.svelte`, `screens/WikiFile.svelte`. **Tests:** `tests/unit/madefile.test.ts`,
  `tests/e2e/plugins.spec.ts`, `tests/e2e/wiki.spec.ts`.

## Rules and pitfalls

- What the box posts is not trusted (lib/sandbox.md: the app in the box shares the page that posts): only a string
  name and a Blob of 1 byte to 500 MB make a file.
- The name is the last part only (no path, no leading dots), without control or direction marks (a name that reads
  "gpj.exe" backwards), cut at 120 characters; nothing left is "download".
- It only makes the offer: nothing is written until a person presses a Save button, and never over a file.

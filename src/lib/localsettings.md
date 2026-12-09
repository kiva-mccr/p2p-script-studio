# `src/lib/localsettings.ts`

The settings file in the folder on this computer (LF-1, docs/local-folder.md): which of the browser's keys are
settings (`SETTINGS`), reading them out of the browser (`gather`), putting a file's into it (`apply`), and reading and
writing `settings.json`.

- **Used by:** `lib/localfolder.svelte.ts`, `screens/LocalSettings.svelte`. **Tests:** `tests/unit/localsettings.test.ts`,
  `tests/e2e/localfolder.spec.ts`.

## Rules and pitfalls

- A new setting kept with `keep` goes in `SETTINGS`, unless it names a script or a folder or belongs to one browser
  (the microphone's id). The unit test fails on a key in the list that the code no longer uses.
- `apply` never removes: a key missing from the file keeps the browser's value, or a setting first kept by a newer
  copy of the app would be wiped by an older file. Never set and `''` are the same choice (`keep` writes `''` to clear).
- `writeSettings` writes only the keys it is given into the file as it is, so another browser's other choices and a
  newer copy's keys survive.
  Writes wait for one another: two at once each read the file before the other wrote, and the second lost the
  first's keys (a pick's whole write against a changed setting's small one; found 2026-12-09); `inTurn`, lib/inturn.md.
- Values are the browser's own strings, never parsed here: each setting's reader already copes with a bad value.

# `src/lib/pluginzip.ts`

A plugin from one zip (PL-3, docs/plugins.md "From one zip"; mock-up https://claude.ai/artifact/7ERMHWEh7iuCcErn4FibWz):
`openZip` opens a dropped .zip with fflate (MIT, already in the app, fetched only now) and guesses the details: the app
(plugin.json's, else index.html, else the only .html at the top), the name (plugin.json, the app's `<title>`, the zip's
name), the licence (plugin.json, else `licenceOf` on LICENSE / LICENSE.txt / LICENSE.md / LICENCE / COPYING).
`complete` says whether it can go straight to the "Add …?" page (Kiva's pick); `manifestOf` is the plugin.json it gets;
`loadFromZip` builds that page's `Loaded` from the zip before anything is written.

- **Used by:** `screens/Plugins.svelte`. **Tests:** `tests/unit/pluginzip.test.ts`, `tests/e2e/plugins.spec.ts`.

## Rules and pitfalls

- The zip is someone else's: every entry's name is checked before anything is kept. `..`, a leading `/` or an empty
  part refuses the whole zip (it would land outside the plugin's folder), as do names the Windows drive can't hold
  (`: * ? " < > |`, control marks, a trailing dot or space, CON, NUL and the other device names) and two names that differ only in letter case. Hidden files (`.git/`,
  `.DS_Store`) and `__MACOSX/` are left out. A `\` between folders (PowerShell 5.1's zips) is read as `/` first, so
  `..\` is refused like `../`.
- What plugin.json names (app, adapter) must be in the zip in the same letter case: the folder is read back by that
  exact name. Otherwise it is a problem and the form opens (fresh-eyes review).
- fflate is imported inside the `try`: a chunk that won't load says so like a zip that can't be opened.
- Sizes are counted from the zip's own headers in fflate's `filter`, before anything is unpacked: over 500 files or
  50 MB unpacked refuses it whole.
- One top folder that holds everything (a GitHub "Download ZIP": `name-main/`) is dropped.
- Nothing is written before Allow: the "Add …?" page is read from the zip exactly as `loadPlugin` reads the folder (the
  same plugin.json text, the app and adapter as UTF-8 text), so its mark is the folder's. Plugins.svelte writes on
  Allow (`putPlugin`), reads the folder back and agrees only if the mark is the same; otherwise it asks again.
- A zip's own plugin.json is used as it is when it reads and the files it names are in the zip; if it is refused, the
  form shows why and the details are guessed (its adapter and asks are left out). Changed in the form, a good one keeps
  its adapter and asks.
- `licenceOf` is our own (about 20 lines): no maintained library reads a licence's text in the browser
  (spdx-license-list is only the texts, 2026-12-18). It knows the common open-source licences and an
  `SPDX-License-Identifier:` line; anything else gives '' and the form asks for it.
- Only the app (and its adapter) runs in the locked box: the other files are kept in the folder (an app that loads its
  own .js beside it still won't run until bundled, docs/plugins.md "What an app must be").

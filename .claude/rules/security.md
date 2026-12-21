---
paths:
  - "src/**"
  - "public/**"
---
# Security

Rules that keep the page's policy, the sealed file and untrusted script text sound. The build, CI and the deploy
are in build-deploy.md. Learnt from earlier steps: add a rule here when a step teaches one, and a test for it when a
look at the files can hold it (`tests/unit/rules.test.ts`).

- Script files are untrusted (SE-3): script text reaches HTML only through `toHtml` (or another escaper); links only
  http(s); a folder file opens through `openFile` (lib/openfile.md), never a blob: tab of its own type.
  `untrusted.spec.ts` / `untrusted.test.ts` hold the attacks: a new place script text is shown gets a line there.
- The built page has a Content Security Policy (SE-1, lib/csp.md). e2e specs import `test` from `./base`, which fails
  a test on any policy refusal; a feature that needs a new source adds the narrowest one in `lib/csp.ts`, with why.
- The wiki's calculators run only in public/sandbox.html (AP-69, lib/sandbox.md), framed `sandbox="allow-scripts"`;
  its headers come from a second Cloudflare rule (`SANDBOX_HEADERS`). Never `allow-same-origin` on that frame.
  What the box hands back (a download, a picture, WK-1) becomes a file only through `madeFile` (lib/madefile.md) and
  is only ever an offer: saved when a person presses a button, under a new name, never over a file. A picture the
  app asks the box to draw for it (a Word page, EX-32, lib/wordpage.md; a PowerPoint's slide or a web page, AS-38b,
  lib/boxpicture.md) is shown only once `createImageBitmap`
  decodes it, and never saved.
- Plugins (PL-1, lib/plugins.md) run in the same box, only at the fingerprint agreed to. plugin.json is untrusted text
  (`readManifest` checks every field; shown as text only). The box can't switch off WebRTC (lib/sandbox.md): the app
  never says a plugin "can't send anything out", and whatever hands a plugin data says so where the person agrees.
  A plugin's messages (PL-1c, Penpal) are answered only for what its agreed plugin.json `asks`, and what it sends is
  checked in one place (`checkSuggestion`); a plugin never changes the script, it suggests (screens/PluginBox.md).
- For IT (SE-8) is made from `lib/forit.ts`: a new IndexedDB database, a script-naming storage key or a new address goes
  there, and `UPDATE_DOCS=1 npx vitest run forit` rewrites docs/for-it.md (the test fails until it matches).
- `npm run build` also makes the sealed file (SE-10, lib/sealed.md); a worker made other than with
  `new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })` breaks it.
- A worker never imports a `.svelte.ts` file, even through another file: `$state` is not defined in a worker (found
  by the voice-over's worker, 2026-12-09; `rules.test.ts` follows the imports).
- Tests runs knip (knip.jsonc): an export nothing outside its file uses drops `export`, a function only tests use
  goes (or moves into the test), and a package imported anywhere is listed in package.json. Something reached other
  than by an import goes in knip.jsonc's `entry`, with why.

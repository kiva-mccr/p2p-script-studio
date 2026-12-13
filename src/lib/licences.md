# `src/lib/licences.ts`

The licences list (LI-1, Kiva 2026-12-13): a Vite plugin (in `vite.config.ts`) that writes `licences.txt` beside the
built site, listing every open-source piece the app ships with its licence text, and hands the same text to the sealed
build (`virtual:licences`). `screens/Licences.svelte` shows it. Library: rollup-plugin-license (MIT), which reads what
is really bundled.

- **Used by:** `vite.config.ts`. **Tests:** `tests/unit/licences.test.ts`, `tests/e2e/licences.spec.ts`.

## Rules and pitfalls

- Workers are bundled in builds of their own: `licencesWorker()` sits in `worker.plugins`, or their pieces
  (@mediabunny/mp3-encoder, transformers, onnxruntime) are missed. Workers are built before the page's bundle is written,
  so `generateBundle` sees them all.
- What the plugin can't see is in `BY_HAND`: LAME (inside @mediabunny/mp3-encoder's .wasm, LGPL though the package says
  MPL-2.0), libheif and libde265 (LGPL-3.0, inside heic-to's .wasm), the Inter font (CSS, not a module) and the speech models (on the files site). A new font, .wasm built from
  another project, or model goes there, with its licence text (`src/licences/` when no package holds it).
- The build fails on a GPL or AGPL piece, or one with no licence (`allowed`): those would bind this MIT app's own code.
  A dual "MIT OR GPL" also fails, to be safe: add it by hand if it ever matters. A package with no licence field but an
  MIT licence file (svelte-toolbelt) counts as MIT.
- The sealed build reads `dist/licences.txt`, so it must run after the website's (`npm run build` does both, in order).
- A vite config outside the repo (`-c /tmp/x.ts`) changes the root and breaks the box build: try plugins in the repo.

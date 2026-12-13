# `src/lib/boxbuild.ts`

A Vite plugin (PL-1c): builds `src/box/studio.ts` (Penpal 8 and the few lines that leave `studioBox()` on the box's
window) into one small self-running script and puts it inside `sandbox.html`'s own inline script, in place of the
`/*STUDIO_BOX*/` mark in `public/sandbox.html`. The locked box can load no file (its policy names no address, and the
site's Cross-Origin-Resource-Policy refuses a file to a frame with no origin), so the library has to be in the page.

- **Used by:** `vite.config.ts` (the website's build and the dev server). **Tests:** `tests/unit/boxbuild.test.ts`
  (the mark is replaced, one `</script`, nothing loaded), `tests/e2e/plugins.spec.ts` (a plugin talks to the site
  through it).

## Rules and pitfalls

- `public/sandbox.html` must keep exactly one `/*STUDIO_BOX*/`, before the box's own script: `withBox` throws without
  it, so a build never ships a box that silently has no `studio`.
- The built script is put in with a replace function (a `$` in minified code would be read as a pattern) and with
  `</script` escaped.
- `closeBundle` rewrites `dist/sandbox.html` only in a build: the dev server and Vitest call the hook too when they
  close. The dev server answers `/sandbox.html` itself, since it serves public/ as it is.
- The sealed build does not use it: the sealed file has no sandbox.html.
- The page grows by about 10 KB. `scripts/livecheck.ts` compares the live sandbox.html with the built one, so it sees
  this script too.
- The built script is kept for each state of `src/box/studio.ts` (its modified time), so the dev server builds it
  once, not on every plugin opened.
- WK-1: src/box/studio.ts also holds `studioSnap` (modern-screenshot's `domToBlob`), so the built script is about
  31 KB (Penpal alone was 9 KB); `boxbuild.test.ts` holds it under 40 KB. The page is fetched once and cached.

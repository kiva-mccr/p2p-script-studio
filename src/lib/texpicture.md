# `src/lib/texpicture.ts`

Equations as pictures for a canvas (EQ-2, Kiva's go 2026-12-11): `texPictures(texs, size)` draws each `$…$` with KaTeX
(mhchem's `\ce` and `\pu`, and `\textcolor`, as Review) and turns it into a canvas with modern-screenshot, both
already in the app, so the exported video's on-screen title shows real equations. No new library: MathJax's SVG output
was the other choice (no fonts to inline), but it is a second renderer that would look unlike Review.

- **Used by:** `lib/video.ts` (`titlePictures`, before the first frame). **Tests:** `tests/e2e/video.spec.ts`
  ("draws its equations").

## Rules and pitfalls

- An equation KaTeX can't read is kept as none, and left out of the map; video.ts then draws its `plainTex`. A load
  that fails (KaTeX's or modern-screenshot's chunk after a deploy, a font that answers 404) is left out too but not
  kept, so the next export tries again (found by the fresh-eyes review: a kept failure lasted until a reload).
- KaTeX's fonts are inlined by us (`katexFonts`: each KaTeX @font-face's .woff2 as a data: URL, passed as
  modern-screenshot's `font.cssText`). Its own font embedding parses the sheets through a new `<style>` tag, which the
  page's policy refuses (`style-src 'self'`, lib/csp.md): the picture failed with "reading 'cssRules'" of null.
  Without the fonts the SVG image draws KaTeX in a fallback font. A face the build already inlined (`data:`, every
  font in the sealed file, KaTeX_Size3 on the site) is kept as it is; a fetch that isn't `ok` throws.
- KaTeX's HTML is drawn in a box off the screen (computed styles need the page), then taken away. The picture is made
  at twice its size (`SHARP`) and drawn at `width`/`height`, so it stays sharp.
- Kept for the whole visit by size and code: the preview's third-size frames and the full-size export each make
  theirs once.

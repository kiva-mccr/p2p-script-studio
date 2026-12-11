# `src/lib/texpicture.ts`

Equations as pictures for a canvas (EQ-2, Kiva's go 2026-12-11): `texPictures(texs, size)` draws each `$…$` with KaTeX
(mhchem's `\ce` and `\pu`, and `\textcolor`, as Review) and turns it into a canvas with modern-screenshot, both
already in the app, so the exported video's on-screen title shows real equations. No new library: MathJax's SVG output
was the other choice (no fonts to inline), but it is a second renderer that would look unlike Review.

`texImage` (an attachment) shows one as an `<img>` in the on-screen text over the timeline's preview, so the preview
and the video look the same.

- **Used by:** `lib/video.ts` (`titlePictures`, before the first frame), `screens/TimelinePreview.svelte` (`texImage`).
  **Tests:** `tests/e2e/video.spec.ts` ("draws its equations"), `tests/e2e/timeline.spec.ts` ("equations are drawn
  over the preview").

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
- The preview shows pictures, not KaTeX's HTML (found on the live site after PR 636): that HTML's placed parts (sub-
  and superscripts, `position: relative`) were painted past the small preview's … and under the big one's second
  line; neither `contain: paint` nor `overflow: clip` on the equation stopped it. An `<img>` is one box, hidden whole,
  and Feedback's Cover greys it as any picture. Its plain form is its `alt`.
- The fonts are read only once KaTeX's stylesheet is in (`loadKatex` first): read alongside it, the preview found
  none, kept an empty list for the visit (KaTeX in a fallback font), and modern-screenshot, given no `cssText`, read
  the sheets through a `<style>` tag the policy refused (untrusted.spec's policy watch found it).

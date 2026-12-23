# `src/lib/boxpicture.ts`

A picture of someone else's file drawn in the locked box (AS-38b, Kiva 2026-12-21: "all assets in the asset browser
should have a thumbnail if possible"; mock-up https://claude.ai/artifact/1LxH1kUyg6FSSYhqAeC5Lp). `slidePicture(file)`:
a PowerPoint's slide 1, drawn by PptxViewJS (MIT) on a canvas, and the slide count. `pagePicture(file)`: a web page
(.html) as it looks at the top, 960 × 540, with its scripts taken out (Kiva's pick: drawn, not run).

- **Used by:** `lib/preview.ts` (`boxed`). **Tests:** `tests/e2e/thumbnails.spec.ts`.

## Rules and pitfalls

- Why the box (public/sandbox.html, lib/sandbox.md): both files are someone else's, and a page or a deck can carry
  anything. Nothing about the app's policy or the box's changed. The box loads no file, so jszip and PptxViewJS go
  in as text (`?raw` imports, fetched only when such a file is shown: start-up is unchanged).
- PptxViewJS's UMD build won't start without Chart.js: `window.Chart` is a stand-in, so a chart on slide 1 is blank.
- A web page is read by DOMParser inside the box, never the app: the app's own policy reports every inline handler
  (`onload=…`) a parse in the app meets, even in a document that never runs (e2e tests fail on any report). Scripts,
  frames, `<base>`, `<meta http-equiv>` and every `on…` attribute are taken out before the page is put in place.
- The page's text is handed over inside an inline script as JSON with every `<` written `\u003c`, so nothing in it
  can end the script.
- What the box sends back is used only once `createImageBitmap` decodes it (lib/preview.ts), never as sent.
- Each picture waits at most 20 s (`WAIT`); the sealed app (file://) has no box, so there these files keep their icon.
- lib/wordpage.ts draws Word files the same way but keeps its box open for later pages; this one closes at once.
- A web page's addresses (`src`, `href`, …) other than data: and blob: are taken out, `<link>` too, and a picture
  left with none is removed: the box would refuse them anyway, and each refusal is reported (e2e tests fail on any),
  and the snapshot fetched an `<img>` with no address as the box's own page.
- tests/e2e/untrusted.spec.ts's `planted` counts the app's own box (`sandbox="allow-scripts"`, /sandbox.html) as no
  planted frame: it is there while a hostile page's picture is drawn.
- A deck's saved picture (the fallback, and Keynote's only one) is read with `zipPart` (lib/zip.ts): the zip's list
  and that one part, never the whole file (KP-99: a deck with videos can be hundreds of MB).

// A picture of someone else's file drawn in the locked box (AS-38b, Kiva 2026-12-21: "all assets in the asset browser
// should have a thumbnail"): a PowerPoint's slide 1 (PptxViewJS) and a web page (.html, its scripts taken out). The
// box (public/sandbox.html, lib/sandbox.md) can't reach the folder, the app or the network; the page handed to it
// carries what draws the file. Fetched only when such a file is shown.

import type { Preview } from './preview';
import { keepThumb, shrink } from './thumbs';

/** What the box gave back: a PNG, and for slides how many there are. */
type BoxPicture = { png: Blob; pages: number };

// AS-38b: a PowerPoint's slide 1 (drawn by PptxViewJS, else the picture PowerPoint saved inside the file) or a web
// page (its scripts taken out), drawn in the locked box. What the box sends is only used once it decodes as a picture;
// its small copy is kept with `key`, as a Word page's is.
export async function boxed(file: File, kind: 'slides' | 'page', key?: string): Promise<Preview | null> {
  // A Keynote file (AS-38c) is only ever its saved picture: nothing here draws one.
  const keynote = /\.key$/i.test(file.name);
  const drawn = keynote ? null : kind === 'slides' ? await slidePicture(file) : await pagePicture(file);
  const png = drawn?.png ?? (kind === 'slides' ? await savedSlide(file, keynote) : null);
  if (!png) return null;
  const bitmap = await createImageBitmap(png);
  try {
    const small = await shrink(bitmap, bitmap.width, bitmap.height);
    const pages = drawn?.pages ?? 0; // 0: not known (a saved picture alone)
    if (key) keepThumb(key, file, small, { pages });
    return kind === 'slides' ? { kind, url: URL.createObjectURL(small), pages } : { kind, url: URL.createObjectURL(small) };
  } finally {
    bitmap.close();
  }
}

// The small picture of slide 1 PowerPoint saves in a .pptx ("Save preview picture", on by default), when drawing it
// failed: often older than the slide (a known PowerPoint caching fault), so only the fallback. Keynote saves one too
// (preview.jpg, QuickLook/Thumbnail.jpg in older files). Only that part of the zip is unpacked (fflate).
const SAVED = { pptx: ['docProps/thumbnail.jpeg'], key: ['preview.jpg', 'QuickLook/Thumbnail.jpg'] };
async function savedSlide(file: File, keynote: boolean): Promise<Blob | null> {
  try {
    const { unzipSync } = await import('fflate');
    const names = keynote ? SAVED.key : SAVED.pptx;
    const found = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => names.includes(f.name) });
    const saved = names.map((n) => found[n]).find(Boolean);
    return saved ? new Blob([saved as BlobPart], { type: 'image/jpeg' }) : null;
  } catch {
    return null;
  }
}

// Each wait is at most this long: a file the library chokes on must not hold the tile forever.
const WAIT = 20_000;

/** Draws in a new hidden box: `html` is put in place, then `file` handed in (PL-1b) when given. With `snap` the box's
 * own picture (WK-1) is asked for once the page is in place; else the page posts `{ snapped, pages }` itself. null
 * when it can't (the sealed app has no box; a damaged file; too slow). */
async function boxPicture(html: string, file: File | null, snap: boolean): Promise<BoxPicture | null> {
  if (__SEALED__) return null;
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.title = 'File picture';
  // Off the page but laid out (a hidden frame draws nothing), at a 16:9 screen's shape.
  frame.style.cssText = 'position:fixed;left:-12000px;top:0;width:960px;height:540px;border:0;pointer-events:none';
  let heard: (e: MessageEvent) => void = () => {};
  const got = new Promise<BoxPicture | null>((done) => {
    heard = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow || !e.data || typeof e.data !== 'object') return;
      if (e.data.ready) frame.contentWindow?.postMessage({ html }, '*');
      else if (e.data.loaded) {
        if (file) frame.contentWindow?.postMessage({ file }, '*');
        // A page's pictures are data: or blob: addresses: a moment lets them draw.
        if (snap) setTimeout(() => frame.contentWindow?.postMessage({ snap: true }, '*'), 300);
      } else if ('snapped' in e.data) {
        const png = e.data.snapped;
        done(png instanceof Blob && png.type === 'image/png' ? { png, pages: Math.max(1, Number(e.data.pages) || 1) } : null);
      }
    };
  });
  addEventListener('message', heard);
  frame.src = './sandbox.html';
  document.body.append(frame);
  try {
    return await Promise.race([got, new Promise<null>((done) => setTimeout(() => done(null), WAIT))]);
  } finally {
    removeEventListener('message', heard);
    frame.remove();
  }
}

const inline = (code: string) => `<script>${code.replace(/<\/script/gi, '<\\/script')}</script>`;

// The PowerPoint page: PptxViewJS (MIT) and JSZip, which it needs, handed over as text (the box loads no file). It
// draws slide 1 on a canvas when the file comes into its file box, and posts the canvas as a PNG with the slide count.
// `Chart` is a stand-in: the library won't start without Chart.js, which only draws charts (a chart on slide 1 is left
// blank). Plain script: it runs in the box, not built by Vite.
const SLIDES = `
(function () {
  var input = document.getElementById('deck'), canvas = document.getElementById('slide');
  var tell = function (blob, pages) { parent.postMessage({ snapped: blob instanceof Blob ? blob : null, pages: pages }, '*'); };
  input.addEventListener('change', function () {
    var file = input.files && input.files[0];
    if (!file) return;
    var viewer = new PptxViewJS.PPTXViewer({ canvas: canvas });
    viewer.loadFile(file).then(function () { return viewer.render(); }).then(function () {
      canvas.toBlob(function (blob) { tell(blob, viewer.getSlideCount()); }, 'image/png');
    }).catch(function () { tell(null, 0); });
  });
})();`;

/** A PowerPoint's slide 1, and how many slides. */
async function slidePicture(file: File): Promise<BoxPicture | null> {
  const [zip, pptx] = await Promise.all([import('jszip/dist/jszip.min.js?raw'), import('pptxviewjs/dist/PptxViewJS.min.js?raw')]);
  const html = `<meta charset="utf-8"><style>html,body{margin:0;background:#fff}</style><input type="file" id="deck" hidden>` +
    `<canvas id="slide" width="960" height="540"></canvas>${inline(zip.default)}${inline('window.Chart = function () {};')}${inline(pptx.default)}${inline(SLIDES)}`;
  return boxPicture(html, file, false);
}

// The web page's page: the person's page goes in as text, and is read in the box by DOMParser, which runs nothing; its
// scripts, frames and inline handlers are taken out before it is put in place, so it is drawn, never run. Read in
// the box, not the app: the app's own policy reports every inline handler a parse there meets.
const PAGE = `
(function () {
  var doc = new DOMParser().parseFromString(window.studioPage, 'text/html');
  [].forEach.call(doc.querySelectorAll('script, noscript, base, link, meta[http-equiv], iframe, frame, object, embed'), function (el) { el.remove(); });
  // Handlers go; so does every address the box would refuse (it reaches no network): only data: and blob: stay.
  [].forEach.call(doc.querySelectorAll('*'), function (el) {
    [].slice.call(el.attributes).forEach(function (a) {
      if (/^on/i.test(a.name) || (/^(src|srcset|href|poster|background|data|xlink:href)$/i.test(a.name) && !/^\\s*(data|blob):/i.test(a.value))) el.removeAttribute(a.name);
    });
  });
  // A picture left with no address would be fetched as the box's own page by the snapshot: it goes.
  [].forEach.call(doc.querySelectorAll('img, picture, video, audio, source, track, input[type=image]'), function (el) {
    if (!el.hasAttribute('src') && !el.hasAttribute('poster') && !el.querySelector('[src]')) el.remove();
  });
  var fit = doc.createElement('style');
  fit.textContent = 'html{width:960px!important;height:540px!important;overflow:hidden!important}';
  doc.head.appendChild(fit);
  document.replaceChild(document.importNode(doc.documentElement, true), document.documentElement);
})();`;

/** A web page (.html) as it looks at the top, at a 16:9 screen's size, with its scripts and inline handlers taken out
 * (Kiva's pick: drawn, not run). */
async function pagePicture(file: File): Promise<BoxPicture | null> {
  const text = JSON.stringify(await file.text()).replace(/</g, '\\u003c');
  return boxPicture(`${inline(`window.studioPage = ${text};`)}${inline(PAGE)}`, null, true);
}

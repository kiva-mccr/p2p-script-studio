// A Word file's pages as pictures (EX-32, Kiva's Go 2026-12-18): docx-preview (Apache-2.0) draws the .docx as a web
// page, which needs <style> tags the app's policy refuses, and the file is someone else's, so it is drawn in the
// locked box (public/sandbox.html, lib/sandbox.md). The box can load no file, so the library is handed over as text
// with the page that runs it; it takes the Word file as a plugin takes one (PL-1b), draws it, and takes a picture of
// one page at a time (WK-1's modern-screenshot) when asked. Fetched only when a Word file is shown.

// The page handed to the box: the libraries, a file box that takes the Word file, and the code that draws it and
// answers `{ wordPage: n }` with `{ wordSnap: { page, blob } }`. Plain script: it runs in the box, not built by Vite.
const DRAW = `
(function () {
  var input = document.getElementById('word'), at = document.getElementById('pages'), pages = [];
  var tell = function (data) { parent.postMessage(data, '*'); };
  input.addEventListener('change', function () {
    var file = input.files && input.files[0];
    if (!file) return;
    docx.renderAsync(file, at, null, { inWrapper: false, breakPages: true, ignoreLastRenderedPageBreak: false, useBase64URL: true })
      .then(function () {
        pages = [].slice.call(at.querySelectorAll('section.docx'));
        tell({ wordPages: pages.length });
      }, function () { tell({ wordPages: 0 }); });
  });
  addEventListener('message', function (e) {
    if (e.source !== parent || !e.data || typeof e.data.wordPage !== 'number') return;
    var n = e.data.wordPage, done = function (blob) { tell({ wordSnap: { page: n, blob: blob instanceof Blob ? blob : null } }); };
    if (!pages[n - 1]) return done(null);
    pages.forEach(function (page, i) { page.style.display = i === n - 1 ? '' : 'none'; });
    // The picture is of the whole box's page: made exactly as wide as the Word page.
    document.documentElement.style.width = pages[n - 1].offsetWidth + 'px';
    try { window.studioSnap().then(done, function () { done(null); }); } catch (err) { done(null); }
  });
})();`;

// White like paper, with nothing around the page drawn.
const STYLE = 'html{background:#fff}body{margin:0}section.docx{margin:0!important;box-shadow:none!important}';

async function boxPage(): Promise<string> {
  const [zip, docx] = await Promise.all([import('jszip/dist/jszip.min.js?raw'), import('/node_modules/docx-preview/dist/docx-preview.min.js?raw')]);
  const inline = (code: string) => `<script>${code.replace(/<\/script/gi, '<\\/script')}</script>`;
  return `<style>${STYLE}</style><input type="file" id="word" hidden><div id="pages"></div>${inline(zip.default)}${inline(docx.default)}${inline(DRAW)}`;
}

/** A Word file drawn in the box: how many pages it has, and a picture of each page when asked. `close` takes the box
 * away; until then it keeps the drawn file, so later pages come without drawing it again. */
export type WordPages = { pages: number; page(n: number): Promise<Blob | null>; close(): void };

// Each step waits at most this long: a file the library chokes on must not hold the preview forever.
const WAIT = 20_000;

/** Draws `file` in a new hidden box, or null when it can't (the sealed app has no box; a damaged file; too slow). */
export async function openWord(file: File): Promise<WordPages | null> {
  if (__SEALED__) return null;
  const html = await boxPage();
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.title = 'Word page';
  // Off the page but laid out (a hidden frame draws nothing): wide enough for a landscape page.
  frame.style.cssText = 'position:fixed;left:-12000px;top:0;width:1200px;height:1600px;border:0;pointer-events:none';
  const waiting = new Map<number, (blob: Blob | null) => void>();
  let counted: ((pages: number) => void) | null = null;
  const heard = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow || !e.data || typeof e.data !== 'object') return;
    if (e.data.ready) frame.contentWindow?.postMessage({ html }, '*');
    else if (e.data.loaded) frame.contentWindow?.postMessage({ file }, '*');
    else if (typeof e.data.wordPages === 'number') counted?.(e.data.wordPages);
    else if (e.data.wordSnap && typeof e.data.wordSnap.page === 'number') {
      const blob = e.data.wordSnap.blob;
      waiting.get(e.data.wordSnap.page)?.(blob instanceof Blob && blob.type === 'image/png' ? blob : null);
      waiting.delete(e.data.wordSnap.page);
    }
  };
  const close = () => {
    removeEventListener('message', heard);
    frame.remove();
    for (const done of waiting.values()) done(null);
    waiting.clear();
  };
  addEventListener('message', heard);
  frame.src = './sandbox.html';
  document.body.append(frame);
  const pages = await within(new Promise<number>((resolve) => (counted = resolve)), 0);
  if (!pages) return (close(), null);
  // One picture at a time: the box shows one page while it takes it.
  let line: Promise<unknown> = Promise.resolve();
  const page = (n: number) => {
    const taken = line.then(() => {
      if (!frame.isConnected) return null;
      const snapped = new Promise<Blob | null>((resolve) => waiting.set(n, resolve));
      frame.contentWindow?.postMessage({ wordPage: n }, '*');
      return within(snapped, null);
    });
    line = taken;
    return taken;
  };
  return { pages, page, close };
}

function within<T>(work: Promise<T>, otherwise: T): Promise<T> {
  return Promise.race([work, new Promise<T>((resolve) => setTimeout(() => resolve(otherwise), WAIT))]);
}

// Previews of files in Images & files, on comments and in Assets (AP-19, mock-up 41): the work to make one, for the
// kind its name gives (lib/filekinds.ts), or for a name that gives none, the kind inside it. PDF and TIFF readers
// are only fetched when such a file is shown.

import { fileKind, inside, kindName, unnamed } from './filekinds';
import { stillAt } from './frames';
import { quiet } from './quiet';
import { isShared, madeOnce, stampOf } from './madepics';
import { kind, sensed } from './sense';
import { keepThumb, keptThumb, thumbKey } from './thumbs';

export type Preview =
  | { kind: 'image' | 'tif'; url: string }
  | { kind: 'video'; url: string; still: string; duration: number }
  | { kind: 'audio'; url: string }
  | { kind: 'splat'; url: string } // the file itself: drawn from the row's view (GS-1, screens/SplatStill.svelte)
  | { kind: 'pdf' | 'docx'; url: string; pages: number } // a PDF's or a Word file's page 1 (EX-32), and how many
  | { kind: 'text' | 'word'; label: string; lines: string[]; more: boolean };

// How many lines of a text or Word file are shown.
const LINES = 3;

// Makes a file's preview, or null when it has none or it can't be read. Anything with a url is a blob URL the caller
// revokes when done (revokePreview).
// `key` (the script folder's name and the file's path, `thumbKey`) keeps a picture's small copy in this browser
// (PF-21, lib/thumbs.ts): the next time it is made from the copy, without reading the file.
async function makePreviewNow(file: File, name = file.name, key?: string): Promise<Preview | null> {
  const kind = fileKind(name);
  if (key && (kind === 'image' || kind === 'tif' || kind === 'video' || kind === 'word')) {
    const kept = await keptThumb(key, file);
    if (kept && kind === 'word') return { kind: 'docx', url: URL.createObjectURL(kept.small), pages: kept.pages ?? 1 };
    if (kept && (kind === 'image' || kind === 'tif')) return { kind, url: URL.createObjectURL(kept.small) };
    if (kept && kind === 'video') return { kind, url: URL.createObjectURL(file), still: URL.createObjectURL(kept.small), duration: kept.seconds ?? NaN };
  }
  await turn();
  try {
    return await make(file, name, key);
  } finally {
    busy--;
    queue.shift()?.();
  }
}
// With a `key`, made once and shared (lib/madepics.ts): every view showing that file gets the same preview, its URLs
// never revoked by them (`revokePreview` leaves it).
const sharedPreview = (file: File, name = file.name, key?: string) =>
  key ? madeOnce(`preview:${key}@${stampOf(file)}`, () => makePreviewNow(file, name, key), freePreview) : makePreviewNow(file, name);
export const makePreview = sensed('makePreview', sharedPreview, (file, name) => ({ file: kind(name ?? file.name), bytes: file.size }));

// Kiva's idea (PF-21): on opening a script its pictures' small copies (and its videos' stills, PB-9) are made (or found) in the background, one at a
// time, so the asset browser, the Assets tab and Write show them at once. Stops when `stop` aborts (the script is left).
// Each waits for a quiet moment (CR-5, lib/quiet.ts): a first visit spent 30 s of the processor on these while the
// person started typing.
export async function warmThumbs(folder: string, paths: string[], read: (path: string) => Promise<File | null>, stop: AbortSignal) {
  for (const path of paths) {
    const kind = fileKind(path);
    if (stop.aborted) return;
    if (kind !== 'image' && kind !== 'tif' && kind !== 'video') continue;
    await quiet(stop);
    if (stop.aborted) return;
    const file = await read(path).catch(() => null);
    if (file && !stop.aborted) revokePreview(await makePreview(file, path, thumbKey(folder, path)));
  }
}

// AP-39: two previews are made at a time. Scrolling fast brings dozens of rows near at once, and making all their
// previews together held up the page for a second or more.
const AT_ONCE = 2;
let busy = 0;
const queue: (() => void)[] = [];
function turn(): Promise<void> {
  if (busy < AT_ONCE) {
    busy++;
    return Promise.resolve();
  }
  return new Promise((resolve) => queue.push(() => (busy++, resolve())));
}

async function make(file: File, name: string, key?: string): Promise<Preview | null> {
  // FT-1: a name with no extension, or one the list doesn't know, is looked at inside (a JPEG saved as "photo"), and
  // is then treated as if it had the extension found (a GIF so found still moves).
  if (unnamed(name)) name = `${name}.${(await inside(file))?.ext ?? ''}`;
  const kind = fileKind(name);
  try {
    if (kind === 'image' || kind === 'tif') {
      const small = kind === 'image' ? await smallPicture(file, name) : await tifPicture(file);
      if (key && small !== file) keepThumb(key, file, small);
      return { kind, url: URL.createObjectURL(small) };
    }
    if (kind === 'video') {
      const { still, duration } = await videoStill(file);
      if (key) keepThumb(key, file, still, { seconds: duration });
      return { kind, url: URL.createObjectURL(file), still: URL.createObjectURL(still), duration };
    }
    if (kind === 'splat' && !(await splatPly(file, name))) return null;
    if (kind === 'audio' || kind === 'splat') return { kind, url: URL.createObjectURL(file) };
    if (kind === 'text') return { kind, label: kindName(name), ...takeLines(await readStart(file)) };
    if (kind === 'word') return (await wordFirstPage(file, key)) ?? { kind, label: 'Word', ...takeLines(await wordText(new Uint8Array(await file.arrayBuffer()))) };
    if (kind === 'pdf') return { kind, ...(await pdfFirstPage(file)) };
  } catch {
    // Not really that kind of file, or damaged: no preview, only its chip.
  }
  return null;
}

// A shared preview (made with a `key`) is left alone: the store frees it (lib/madepics.ts).
export function revokePreview(preview: Preview | null | undefined) {
  if (!isShared(preview)) freePreview(preview);
}

function freePreview(preview: Preview | null | undefined) {
  if (preview && 'url' in preview) URL.revokeObjectURL(preview.url);
  if (preview?.kind === 'video') URL.revokeObjectURL(preview.still);
}

// GS-1: a .ply is a splat only if its header names a splat's parts (a 3D model's or a point cloud's has none): one
// that isn't keeps its chip. Other splat kinds are only splats.
async function splatPly(file: File, name: string): Promise<boolean> {
  if (!/\.ply$/i.test(name)) return true;
  const head = new TextDecoder().decode(await file.slice(0, 4096).arrayBuffer());
  return /\bproperty \w+ (scale_0|f_dc_0|packed_position)\b/.test(head);
}

// The first lines with something on them, and whether there are more.
export function takeLines(text: string): { lines: string[]; more: boolean } {
  const all = text.replace(/^﻿/, '').split(/\r?\n/).map((line) => line.trimEnd()).filter((line) => line.trim());
  return { lines: all.slice(0, LINES), more: all.length > LINES };
}

// Only the start of a text file is read: a big one is not loaded whole for three lines.
async function readStart(file: File): Promise<string> {
  return new TextDecoder().decode(await file.slice(0, 16384).arrayBuffer());
}

// A .docx is a zip: its text is in word/document.xml, one <w:p> per paragraph, the words in <w:t>.
export async function wordText(zip: Uint8Array): Promise<string> {
  const xml = new TextDecoder().decode(await unzipEntry(zip, 'word/document.xml'));
  return xml
    .split(/<\/w:p>/)
    .map((para) =>
      [...para.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>/g)].map((m) => (m[1] === undefined ? ' ' : m[1])).join(''))
    .map((line) => line.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'))
    .join('\n');
}

// Reads one file out of a zip with fflate (MIT, fetched only now): only the wanted file is unpacked.
export async function unzipEntry(zip: Uint8Array, wanted: string): Promise<Uint8Array> {
  const { unzipSync } = await import('fflate');
  const found = unzipSync(zip, { filter: (f) => f.name === wanted })[wanted];
  if (!found) throw new Error(`${wanted} not in the zip`);
  return found;
}

// EX-32: a Word file's page 1 as it looks, drawn in the locked box (lib/wordpage.ts, fetched only now), with how many
// pages it has; null when it can't be drawn (the sealed app, an old or damaged file), and the first lines show instead.
// Two copies are kept: the preview's small one with `key`, and a big one for the big view (`bigWordPage`), so page 1
// shows there at once.
async function wordFirstPage(file: File, key?: string): Promise<Preview | null> {
  const { openWord } = await import('./wordpage');
  const word = await openWord(file);
  if (!word) return null;
  try {
    const png = await word.page(1);
    if (!png) return null;
    const bitmap = await createImageBitmap(png); // what the box sends is only used once it decodes as a picture
    try {
      const small = await shrink(bitmap, bitmap.width, bitmap.height);
      if (key) keepThumb(key, file, small, { pages: word.pages });
      keepThumb(bigKey(file), file, await shrink(bitmap, bitmap.width, bitmap.height, BIG), { pages: word.pages });
      return { kind: 'docx', url: URL.createObjectURL(small), pages: word.pages };
    } finally {
      bitmap.close();
    }
  } finally {
    word.close();
  }
}

// The big view's page: as tall as a screen shows it, sharp on a hi-dpi one.
const BIG = { tall: 1600, wide: 1300 };
const bigKey = (file: File) => `word page:${file.name}`;

/** A Word file's page 1 made for the big view (EX-32), or null when none is kept yet. A blob URL the caller revokes. */
export async function bigWordPage(file: File): Promise<{ url: string; pages: number } | null> {
  const kept = await keptThumb(bigKey(file), file);
  return kept ? { url: URL.createObjectURL(kept.small), pages: kept.pages ?? 1 } : null;
}

/** A page of the big view as a picture (EX-32): `png` from the box, decoded (so only a picture is shown) and made the
 * big view's size. */
export async function bigPicture(png: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(png);
  try {
    return await shrink(bitmap, bitmap.width, bitmap.height, BIG);
  } finally {
    bitmap.close();
  }
}

// Chrome can't draw TIFF itself: UTIF (small, fetched only now) reads the first page, a canvas makes it a PNG.
async function tifPicture(file: File): Promise<Blob> {
  const UTIF = (await import('utif')).default;
  const buffer = await file.arrayBuffer();
  const [page] = UTIF.decode(buffer);
  UTIF.decodeImage(buffer, page);
  const rgba = UTIF.toRGBA8(page);
  const canvas = document.createElement('canvas');
  canvas.width = page.width;
  canvas.height = page.height;
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(rgba), page.width, page.height), 0, 0);
  return fits(page.width, page.height) ? canvasBlob(canvas) : shrink(canvas, page.width, page.height);
}

// pdf.js (fetched only when a PDF is shown) draws page 1, twice the 120 px it is shown at so it stays sharp.
async function pdfFirstPage(file: File): Promise<{ url: string; pages: number }> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  // In the sealed app the worker's file is a data: URL, which its policy won't run as a script: it becomes a blob:
  // worker instead (allowed), made once.
  if (__SEALED__) pdfjs.GlobalWorkerOptions.workerPort ??= new Worker(URL.createObjectURL(await (await fetch(worker.default)).blob()), { type: 'module' });
  else pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 240 / page.getViewport({ scale: 1 }).height });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return { url: await canvasUrl(canvas), pages: doc.numPages };
  } finally {
    void task.destroy();
  }
}

function canvasBlob(canvas: HTMLCanvasElement, type = 'image/png'): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no picture'))), type, 0.85));
}
const canvasUrl = async (canvas: HTMLCanvasElement) => URL.createObjectURL(await canvasBlob(canvas));

// AP-39: previews are shown at most 120 px tall, so they are made at most twice that (sharp on a hi-dpi screen) and
// 640 px wide. A camera photo shown as itself made Chrome unpack all 12 megapixels each time it came on screen:
// scrolling fell to a few frames a second and showed blank patches.
const TALL = 240;
const WIDE = 640;
const fits = (w: number, h: number) => h <= TALL && w <= WIDE;

// A small copy of a picture, or the file itself when it is small already. SVG and GIF (it may move) stay as they are.
async function smallPicture(file: File, name: string): Promise<Blob> {
  if (/\.(svg|gif)$/i.test(name)) return file;
  const bitmap = await createImageBitmap(file);
  try {
    return fits(bitmap.width, bitmap.height) ? file : await shrink(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

async function shrink(source: ImageBitmap | HTMLCanvasElement | HTMLVideoElement, w: number, h: number, most = { tall: TALL, wide: WIDE }): Promise<Blob> {
  const scale = Math.min(1, most.tall / h, most.wide / w);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const small = await createImageBitmap(source, { resizeWidth: canvas.width, resizeHeight: canvas.height, resizeQuality: 'high' });
  canvas.getContext('2d')!.drawImage(small, 0, 0);
  small.close();
  return canvasBlob(canvas, 'image/webp');
}

// `take` (a still, a bitmap) of `video` right after `seeked`. On a busy page the sought frame may not be there yet,
// and createImageBitmap then calls the video "not usable" (seen under load, 2026-12-10): `take` is tried again once
// the next frame is shown. Waiting for a frame every time hung instead: the sought frame had often been shown before
// `seeked`, and none came after.
export async function onFrame<T>(video: HTMLVideoElement, take: () => Promise<T>): Promise<T> {
  const shown = nextFrame(video); // asked for before the first try, so a frame that comes during it isn't missed
  shown.catch(() => {});
  return take().catch(async () => {
    await shown; // not usable yet: the sought frame is still on its way
    return take();
  });
}

// Waits until `video`'s sought frame can really be drawn (drawImage draws a blank, without an error, before that).
export function frameThere(video: HTMLVideoElement): Promise<void> {
  return onFrame(video, async () => (await createImageBitmap(video)).close());
}

function nextFrame(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('too slow')), 15000);
    video.requestVideoFrameCallback(() => (clearTimeout(timer), resolve()));
  });
}

// A video's preview is a still from its start and its length; the player is only made when ▶ is pressed (AP-39: a
// <video> per row kept a decoder each, and 150 of them took 14 s to show). One the browser can't play gives no
// preview (an error), so its chip says its kind and size.
async function videoStill(file: File): Promise<{ still: Blob; duration: number }> {
  // RL-1: read by Mediabunny; a <video> only when WebCodecs can't. AS-14a: in a worker, WIDE px wide, so the page
  // never draws a whole frame (a 4K one took the page about 10 ms a video, 40 slowed 4×).
  const decoded = await stillAt(file, 0.1, WIDE);
  if (decoded) {
    try {
      return { still: await shrink(decoded.still, decoded.still.width, decoded.still.height), duration: decoded.duration };
    } finally {
      decoded.still.close();
    }
  }
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  try {
    video.muted = true;
    video.preload = 'auto';
    const ready = (event: string) =>
      new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('too slow')), 15000);
        video.addEventListener(event, () => (clearTimeout(timer), resolve()), { once: true });
        video.addEventListener('error', () => (clearTimeout(timer), reject(new Error('no video'))), { once: true });
      });
    const loaded = ready('loadeddata');
    video.src = url;
    await loaded;
    const seeked = ready('seeked');
    video.currentTime = 0.1;
    await seeked;
    if (!video.videoWidth) throw new Error('no picture');
    const still = await onFrame(video, () => shrink(video, video.videoWidth, video.videoHeight));
    return { still, duration: Number.isFinite(video.duration) ? video.duration : NaN };
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
    video.load();
  }
}


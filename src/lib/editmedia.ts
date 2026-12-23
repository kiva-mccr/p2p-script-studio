// The .zip for Resolve and Premiere (EX-19, board 68): the plan's media made in the browser (files copied, .svg drawn
// as PNG, cards and collages drawn, takes turned into WAV), measured for the XML, and zipped with the .xml beside them.

import { readFile } from './read';

import { isSplat, isVideo } from './filekinds';
import { assetFile } from './folder';
import { collageBoxes, type Box } from './collage';
import { editedLength, sourceTime, type ClipEdit } from './clipedit';
import { cropped, picturePart } from './warp';
import { editFrame, howToOpen, toSrt, toXml, type EditHow, type Info, type Plan, type Source } from './editxml';
import { cleaned, decoder, readTake } from './voiceexport';
import { wav } from './wav';
import { zip, type ZipEntry } from './zip';
import { eachAtOnce } from './atonce';
import { subdir } from './dirs';
import { sensed } from './sense';
import { frameAt } from './frames';
import { frameThere } from './preview';

const RATE = 48000;

// Makes the zip. `missing` lists the files that couldn't be read: the editor sees those clips offline.
async function editZipNow(dir: FileSystemDirectoryHandle, p: Plan, title: string, name: string, how: EditHow): Promise<{ zip: Blob; missing: string[] }> {
  const { width, height } = editFrame(how) ?? { width: 1920, height: 1080 };
  const entries: ZipEntry[] = [];
  const info: Record<string, Info> = {};
  const missing: string[] = [];
  const decode = decoder(RATE);
  // Eight files made at a time (PF-10), each reading its own file from the drive; the zip keeps the plan's order.
  const made = await eachAtOnce([...p.media], ([, source]) => make(dir, source, width, height, decode).catch(() => null));
  [...p.media].forEach(([file, source], i) => {
    const m = made[i];
    if (!m) return void missing.push('path' in source ? source.path : file);
    entries.push({ name: `media/${file}`, data: m.data });
    info[file] = m.info;
  });
  const text = new TextEncoder();
  const top: ZipEntry[] = [{ name: `${name}.xml`, data: text.encode(toXml(p, title, how, info)) }];
  if (p.captions.length) top.push({ name: `${name}.srt`, data: text.encode(toSrt(p.captions)) });
  top.push({ name: 'How to open.txt', data: text.encode(howToOpen(name, p.captions.length > 0)) });
  return { zip: await zip([...top, ...entries]), missing };
}
export const editZip = sensed('build: zip', editZipNow);

type Made = { data: Uint8Array; info: Info };

async function make(dir: FileSystemDirectoryHandle, source: Source, width: number, height: number, decode: (data: ArrayBuffer) => Promise<Float32Array>): Promise<Made | null> {
  const frame = { width, height };
  switch (source.kind) {
    case 'copy': {
      const file = await assetFile(dir, source.path);
      if (!file) return null;
      const data = new Uint8Array(await file.arrayBuffer());
      if (source.video) {
        const v = await openVideo(file).catch(() => null);
        const info = v ? { width: v.videoWidth, height: v.videoHeight, seconds: v.duration } : {};
        if (v) free(v);
        return { data, info };
      }
      const bitmap = await createImageBitmap(file).catch(() => null);
      const info = bitmap ? { width: bitmap.width, height: bitmap.height } : {};
      bitmap?.close();
      return { data, info };
    }
    case 'png': {
      const file = await assetFile(dir, source.path);
      if (!file) return null;
      // A turned or cropped picture (AS-6) or a splat's view (GS-1) on black, as the timeline shows it; an .svg on white.
      if (source.edit || isSplat(source.path)) return { data: await draw(width, height, '#000000', async (g) => fit(g, await picture(file, source.path, false, source.edit, frame), 0, 0, width, height)), info: frame };
      return { data: await draw(width, height, '#ffffff', async (g) => fit(g, await loadImage(file), 0, 0, width, height)), info: frame };
    }
    case 'card':
      return { data: await draw(width, height, '#e9e9e9', (g) => card(g, source.text, width, height, source.find)), info: frame };
    case 'collage': {
      const pictures = await Promise.all(source.paths.map(async (path, i) => {
        const file = await assetFile(dir, path);
        return file ? await picture(file, path, false, source.edits?.[i]).catch(() => null) : null;
      }));
      const data = await draw(width, height, '#000000', (g) => collage(g, pictures, width, height, source.boxes));
      pictures.forEach((pic) => pic && free(pic));
      return { data, info: frame };
    }
    case 'last': {
      const file = await assetFile(dir, source.path);
      if (!file) return null;
      const pic = await picture(file, source.path, true, source.edit, frame);
      const data = await draw(width, height, '#000000', (g) => fit(g, pic, 0, 0, width, height));
      free(pic);
      return { data, info: frame };
    }
    case 'take': {
      let voice: FileSystemDirectoryHandle;
      try {
        voice = await subdir(dir, 'voice');
      } catch {
        return null;
      }
      const file = await readFile(voice, `row-${source.id}.webm`);
      const samples = cleaned(await decode(await file.arrayBuffer()), await readTake(voice, source.id), RATE);
      return { data: wav(samples, RATE), info: { seconds: samples.length / RATE } };
    }
  }
}

export type Drawable = HTMLImageElement | HTMLVideoElement | ImageBitmap | HTMLCanvasElement;
const sizeOf = (d: Drawable) => (d instanceof HTMLVideoElement ? { w: d.videoWidth, h: d.videoHeight } : { w: d.width, h: d.height });

// A picture to draw: an image, or a video's first (or last) frame, as its edit says (AS-5: the cut, the direction,
// the crop; a cropped frame comes back as a canvas, at most `most` in size). An image's turn and crop (AS-6) likewise.
export async function picture(file: File, path: string, lastFrame: boolean, edit?: ClipEdit | null, most = { width: 1920, height: 1920 }, clear = false): Promise<Drawable> {
  if (isSplat(path)) return splatPicture(file, path, edit, most);
  if (!isVideo(path)) {
    const img = await loadImage(file);
    return picturePart(img, img.naturalWidth || 300, img.naturalHeight || 150, edit, most) ?? img;
  }
  // RL-1: decoded by Mediabunny (lib/frames.ts); a <video> sought below only when WebCodecs can't.
  const decoded = await frameAt(file, (length) => moment(edit, length, lastFrame) ?? 0, clear); // `clear`: a see-through video's frame stays so (DR-3b)
  if (decoded) return edit?.crop ? cropped(decoded.frame, decoded.frame.width, decoded.frame.height, edit.crop, most) : decoded.frame;
  const v = await openVideo(file);
  const length = Number.isFinite(v.duration) ? v.duration : 0;
  await new Promise<void>((done, fail) => {
    v.onseeked = () => done();
    v.onerror = () => fail(new Error('video'));
    v.currentTime = moment(edit, length, lastFrame) ?? (lastFrame ? Math.max(0, v.duration - 0.05) : 0.01);
  });
  if (v.videoWidth) await frameThere(v); // PB-7b: drawn right after `seeked`, a busy page could give a blank
  if (!edit?.crop) return v;
  const canvas = cropped(v, v.videoWidth, v.videoHeight, edit.crop, most);
  free(v);
  return canvas;
}

// GS-1: a Gaussian splat drawn from its row's view (its first view without one), 16:9 as large as `most` allows.
async function splatPicture(file: File, path: string, edit: ClipEdit | null | undefined, most: { width: number; height: number }): Promise<ImageBitmap> {
  const width = Math.min(most.width, Math.round((most.height * 16) / 9)), height = Math.round((width * 9) / 16);
  const url = URL.createObjectURL(file);
  try {
    const { splatStill } = await import('./splat');
    return await createImageBitmap(await splatStill(url, path, edit?.view ?? null, width, height));
  } finally {
    URL.revokeObjectURL(url);
  }
}

// The moment of a video's first (or last) frame as its edit says; the file's own start (or end) when unedited.
function moment(edit: ClipEdit | null | undefined, length: number, lastFrame: boolean): number | null {
  if (!length) return null;
  if (!edit) return lastFrame ? Math.max(0, length - 0.05) : 0.01;
  return Math.max(0.01, Math.min(sourceTime(edit, length, lastFrame ? editedLength(edit, length) : 0), length - 0.05));
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  return new Promise<HTMLImageElement>((done, fail) => {
    img.onload = () => done(img);
    img.onerror = () => fail(new Error('image'));
    img.src = url;
  }).finally(() => setTimeout(() => URL.revokeObjectURL(url), 0));
}

// A video's object URL is freed once its frame is drawn (an image's is freed as soon as it has loaded).
export function free(d: Drawable) {
  if (d instanceof HTMLVideoElement) URL.revokeObjectURL(d.src);
}

function openVideo(file: Blob): Promise<HTMLVideoElement> {
  const v = document.createElement('video');
  v.muted = true;
  v.preload = 'auto';
  v.src = URL.createObjectURL(file);
  return new Promise((done, fail) => {
    v.onloadeddata = () => done(v);
    v.onerror = () => fail(new Error('video'));
  });
}

// A PNG of the frame's size, on `ground`.
async function draw(width: number, height: number, ground: string, paint: (g: CanvasRenderingContext2D) => void | Promise<void>): Promise<Uint8Array> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d')!;
  g.fillStyle = ground;
  g.fillRect(0, 0, width, height);
  await paint(g);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('png');
  return new Uint8Array(await blob.arrayBuffer());
}

// The picture as large as fits in the box, centred.
export function fit(g: CanvasRenderingContext2D, d: Drawable, x: number, y: number, w: number, h: number) {
  const { w: dw, h: dh } = sizeOf(d);
  if (!dw || !dh) return;
  const s = Math.min(w / dw, h / dh);
  g.drawImage(d, x + (w - dw * s) / 2, y + (h - dh * s) / 2, dw * s, dh * s);
}

// A collage's pictures in one frame (lib/collage.ts): four in a 2×2 grid, else side by side in a wide frame and one
// above the other in an upright one (SB-3); or in `placed` boxes, once a layout is picked or a place set by hand (step 3).
export function collage(g: CanvasRenderingContext2D, pictures: (Drawable | null)[], width: number, height: number, placed?: Box[]) {
  const boxes = placed ?? collageBoxes(pictures.length, height > width);
  pictures.forEach((pic, i) => pic && fit(g, pic, boxes[i].x * width, boxes[i].y * height, boxes[i].w * width, boxes[i].h * height));
}

// Words on a grey card, wrapped and centred, like the timeline's cards. `find` (#227, board 86): what is still to find
// or film for that row, in smaller grey words under them.
export function card(g: CanvasRenderingContext2D, text: string, width: number, height: number, find: string[] = []) {
  const size = Math.round(Math.min(width, height) / 16);
  const small = Math.round(size * 0.6);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const room = width * 0.8;
  const wrapped = (words: string, font: string, most: number) => {
    g.font = font;
    const lines: string[] = [];
    for (const word of words.split(/\s+/).filter(Boolean)) {
      const line = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && g.measureText(line).width <= room) lines[lines.length - 1] = line;
      else lines.push(word);
    }
    return lines.length > most ? [...lines.slice(0, most - 1), `${lines[most - 1]}…`] : lines;
  };
  const big = `${size}px 'Inter Variable', Inter, system-ui, sans-serif`;
  const note = `${small}px 'Inter Variable', Inter, system-ui, sans-serif`;
  const shown = wrapped(text, big, 8);
  const extra = find.length ? ['Still to find or film:', ...wrapped(find.join(' · '), note, 4)] : [];
  const gap = shown.length && extra.length ? size * 0.6 : 0;
  const tall = shown.length * size * 1.3 + gap + extra.length * small * 1.5;
  let y = (height - tall) / 2;
  g.font = big;
  g.fillStyle = '#3d3d3d';
  for (const line of shown) g.fillText(line, width / 2, (y += size * 1.3) - size * 0.65);
  y += gap;
  g.font = note;
  g.fillStyle = '#5f5f5f';
  for (const line of extra) g.fillText(line, width / 2, (y += small * 1.5) - small * 0.75);
}

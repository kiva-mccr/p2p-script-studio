// The storyboard timeline as a video (SB-3, board 70): the plan EX-19 makes for Resolve and Premiere (lib/editxml.ts),
// drawn frame by frame on a canvas with the takes underneath, and encoded in the browser (WebCodecs, packed by
// mediabunny). MP4 (H.264) where the computer can make it, else WebM. `frame` draws one moment for the preview,
// with the same code as the file.

import { readFile } from './read';

import { isSplat, isVideo } from './filekinds';
import type { Fps, Plan, Source, Item } from './editxml';
import { OWN, frameRate, readFps, readSide, type Own } from './framing';
import { assetFile } from './folder';
import { card, collage, fit, free, picture, type Drawable } from './editmedia';
import { cleaned, decoder, readTake } from './voiceexport';
import { subdir } from './dirs';
import { looped, sourceTime, speedOf, type ClipEdit } from './clipedit';
import { viewBetween } from './splatview';
import { stretch } from './stretch';
import { cropped } from './warp';
import type { Shape } from './timeline';
import type { Box } from './collage';
import { textAt, type TextNow, type Tone, type VideoText } from './videotext';
import { partsText, type Part } from './caption';
import { plainTex } from './plaintex';
import { texPictures, type TexPicture } from './texpicture';
import { sensed } from './sense';

type VideoSize = '720' | '1080';
// The video's settings: its size (its shape comes from the script, unless a size of your own is set, #217) and frame
// rate (30 unless chosen), the word being said lit in the subtitles (EX-30), rows with no take, videos' own sound.
// Whether the subtitles and on-screen text show isn't kept here: it starts as the timeline's View (lib/videotext.ts).
// `find` (#227): placeholders' cards list what their row still has to find or film.
export type VideoHow = { size: VideoSize | 'custom'; fps: Fps | 'custom'; lit: boolean; skip: boolean; sound: boolean; find: boolean } & Own;
export const VIDEO: VideoHow = { size: '1080', fps: '30', lit: false, skip: false, sound: false, find: true, ...OWN };
const RATE = 48000;
const AUDIO_BITS = 128_000;

export function frameSize(size: VideoSize, shape: Shape): { width: number; height: number } {
  const long = size === '720' ? 1280 : 1920;
  const short = size === '720' ? 720 : 1080;
  return shape === 'upright' ? { width: short, height: long } : { width: long, height: short };
}
// The video's frame: 720p or 1080p in the script's shape, or your own size, made even (H.264 needs even sides); null
// while a Custom box holds something that isn't a size.
export function videoFrame(how: VideoHow, shape: Shape): { width: number; height: number } | null {
  if (how.size !== 'custom') return frameSize(how.size, shape);
  const width = readSide(how.ownWidth);
  const height = readSide(how.ownHeight);
  return width && height ? { width: width - (width % 2), height: height - (height % 2) } : null;
}
// Frames a second, exactly (29.97 is 30000/1001), or null while the Custom box isn't a rate.
export function videoFps(how: VideoHow): number | null {
  const fps = how.fps === 'custom' ? readFps(how.ownFps) : Number(how.fps);
  return fps === null ? null : frameRate(fps).exact;
}
// Bits a second for the picture: stills and slow cuts need little. Your own size gets 1080p's, by its pixels.
export function videoBits(how: VideoHow, frame: { width: number; height: number }): number {
  if (how.size !== 'custom') return how.size === '720' ? 1_200_000 : 2_500_000;
  return Math.max(300_000, Math.round((2_500_000 * frame.width * frame.height) / (1920 * 1080) / 1000) * 1000);
}
export const megabytes = (seconds: number, bits: number) => Math.max(1, Math.round((seconds * (bits + AUDIO_BITS)) / 8 / 1e6));


// The clip on the picture track at `t`, or -1 (before the first, after the last, or a gap).
export function itemAt(items: Item[], t: number): number {
  for (let i = items.length - 1; i >= 0; i--) if (items[i].start <= t + 1e-6) return t < items[i].start + items[i].seconds - 1e-6 ? i : -1;
  return -1;
}

// Text wrapped to `room` pixels, at most `most` lines (the last cut with …).
export function wrap(text: string, room: number, measure: (s: string) => number, most = 3): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const line = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && measure(line) <= room) lines[lines.length - 1] = line;
    else lines.push(word);
  }
  if (lines.length > most) return [...lines.slice(0, most - 1), `${lines[most - 1]}…`];
  return lines;
}

// What a clip shows, ready to draw: pictures (one, or a collage's, whose videos play: `videos`), a card, or a video
// playing.
type Playing = { kind: 'video'; next: (local: number) => Promise<CanvasImageSource | null>; done: () => void };
type Ready =
  | { kind: 'pics'; pics: (Drawable | null)[]; collage: boolean; videos?: (Playing | null)[]; boxes?: Box[] }
  | { kind: 'card'; text: string; find?: string[] }
  | Playing;
// What went wrong reading the media: files that can't be read (`missing`), and videos the browser can't decode, so
// they show still, or as a card with their name if not even a still can be had (`stills`).
type Trouble = { missing: Set<string>; stills: Set<string> };

// Reads a clip's media from the folder. A file that can't be read is a card with its name (and named in `missing`).
async function ready(dir: FileSystemDirectoryHandle, source: Source, item: Item, playing: boolean, trouble: Trouble, fps = 30, most = { width: 1920, height: 1920 }): Promise<Ready> {
  // (A video that won't decode is named in `stills` alone, even when it falls back to a card.)
  const lost = (path: string): Ready => (trouble.stills.has(path) || trouble.missing.add(path), { kind: 'card', text: path.split('/').at(-1) || path });
  const one = async (path: string, last = false, edit?: ClipEdit) => {
    const file = await assetFile(dir, path).catch(() => null);
    if (!file) return null;
    return await picture(file, path, last, edit, most).catch(() => null); // a picture with its turn and crop (AS-6)
  };
  // A video played frame by frame, or null (with its path in `stills` when the file is there but won't decode).
  const play = async (path: string, clip: Item): Promise<Playing | null> => {
    const file = await assetFile(dir, path).catch(() => null);
    if (!file) return null;
    const video = await playVideo(file, clip, fps, most).catch(() => null);
    if (!video) trouble.stills.add(path);
    return video;
  };
  switch (source.kind) {
    case 'card':
      return { kind: 'card', text: source.text, find: source.find };
    case 'collage': {
      // Each video in it plays with its edit (`clips`: cut, speed, backwards, crop, fitted to its turn), as the
      // timeline's preview plays it, from its start or from where it was when this stretch began (`into`: a place
      // whose pictures take turns, AS-12, or a start covered by an earlier row's clip); a still stands in until its
      // first frame.
      const on = (i: number): Item => ({ ...item, edit: item.clips?.[i] ?? undefined, into: [item.into?.[i] ?? 0] });
      const videos = await Promise.all(source.paths.map((path, i) => (playing && isVideo(path) ? play(path, on(i)) : null)));
      const pics = await Promise.all(source.paths.map((path, i) => (videos[i] ? null : one(path, false, source.edits?.[i] ?? undefined))));
      source.paths.forEach((path, i) => !pics[i] && !videos[i] && !trouble.stills.has(path) && trouble.missing.add(path));
      return { kind: 'pics', pics, collage: true, videos: videos.some(Boolean) ? videos : undefined, boxes: source.boxes };
    }
    case 'last': {
      const pic = await one(source.path, true, source.edit);
      return pic ? { kind: 'pics', pics: [pic], collage: false } : lost(source.path);
    }
    case 'png': {
      if (playing && isSplat(source.path)) {
        const shot = await playSplat(dir, source.path, item, item.edit ?? source.edit, most).catch(() => null);
        if (shot) return shot;
      }
      const pic = await one(source.path, false, source.edit);
      return pic ? { kind: 'pics', pics: [pic], collage: false } : lost(source.path);
    }
    case 'copy': {
      if (source.video && playing) {
        const video = await play(source.path, item);
        if (video) return video;
      }
      const pic = await one(source.path, false, item.edit);
      return pic ? { kind: 'pics', pics: [pic], collage: false } : lost(source.path);
    }
    case 'take':
      return { kind: 'card', text: '' };
  }
}

// A video's frames in order, decoded as the clip plays; past its end it stays on its last frame (or, AS-21, starts
// its cut again when it `repeats`). An edit (AS-5) picks
// which of the file's frames (the cut, the speed, backwards) and crops each one. Slowed down, a moment between two of
// the file's frames is the two mixed by how far it is between them (`between`), so no frame is shown twice.
async function playVideo(file: File, item: Item, fps: number, most: { width: number; height: number }): Promise<Playing> {
  const { Input, BlobSource, ALL_FORMATS, CanvasSink } = await import('mediabunny');
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  // Any read that fails before playing lets the input go (CR-12 review): only the caller's fallback is left.
  const ready = async () => {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new Error('video');
    const end = Math.max(0, (await track.computeDuration()) - 0.001);
    // The file's frame length, when slowed: each moment asks for its frame and the one after.
    const step = item.edit && speedOf(item.edit, end) < 1 ? 1 / ((await track.computePacketStats(60)).averagePacketRate || 30) : 0;
    return { track, end, step };
  };
  const { track, end, step } = await ready().catch((e) => {
    input.dispose();
    throw e;
  });
  const sink = new CanvasSink(track, { poolSize: 2 });
  const count = Math.ceil(item.seconds * fps);
  const edit = item.edit ?? null;
  const into = item.into?.[0] ?? 0; // already played when the item starts (lib/editxml.ts `into`)
  const at = (f: number) => Math.min(edit ? sourceTime(edit, end, looped(edit, end, into + f / fps)) : into + f / fps, end); // AS-21: round again if it repeats
  const times = function* () {
    for (let f = 0; f < count; f++) {
      yield at(f);
      if (step) yield Math.min(at(f) + step, end);
    }
  };
  const crop = edit?.crop;
  const out = crop ? document.createElement('canvas') : undefined;
  const mixed = step ? document.createElement('canvas') : undefined;
  const frames = sink.canvasesAtTimestamps(times());
  let f = 0;
  let last: CanvasImageSource | null = null;
  return {
    kind: 'video',
    async next() {
      const one = await frames.next();
      const two = step && !one.done ? await frames.next() : null;
      const now = at(f++);
      if (!one.done && one.value) {
        let c = one.value.canvas as HTMLCanvasElement;
        const after = two && !two.done ? two.value : null;
        const w = after ? between(now, one.value.timestamp, after.timestamp) : 0;
        if (mixed && after && w > 0.01) {
          if (mixed.width !== c.width || mixed.height !== c.height) [mixed.width, mixed.height] = [c.width, c.height];
          const g = mixed.getContext('2d', { alpha: false })!;
          g.drawImage(c, 0, 0);
          g.globalAlpha = w;
          g.drawImage(after.canvas, 0, 0, c.width, c.height);
          g.globalAlpha = 1;
          c = mixed;
        }
        last = crop ? cropped(c, c.width, c.height, crop, most, out) : c;
      }
      return last;
    },
    done() {
      void frames.return(undefined);
      input.dispose();
    },
  };
}

// GS-3: a Gaussian splat drawn live a frame at a time, at the size it fills (its place's box, else the frame: a still
// picture was 16:9, cut or barred in any other shape), from its view, gliding to its end view over its turn (`slot`,
// as the preview: a hold after it holds the end view), from where it is when the item starts (`into`). Spark sorts the
// splats again for each view (`settled`), so each frame is whole. A frame it can't draw (an error, the graphics card
// taking the canvas back) is its still picture from then on (review).
async function playSplat(dir: FileSystemDirectoryHandle, path: string, item: Item, edit: ClipEdit | undefined, most: { width: number; height: number }): Promise<Playing> {
  const file = await assetFile(dir, path);
  if (!file) throw new Error('missing');
  const { SplatStage } = await import('./splat');
  const url = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  const stage = new SplatStage(canvas, true, undefined, false);
  const done = () => (stage.destroy(), URL.revokeObjectURL(url));
  try {
    await stage.load(url, path);
  } catch (e) {
    done();
    throw e;
  }
  const b = item.box;
  const width = Math.max(2, Math.round(b ? b.w * most.width : most.width)), height = Math.max(2, Math.round(b ? b.h * most.height : most.height));
  stage.size(width, height);
  const from = edit?.view ?? stage.first, to = edit?.end;
  const long = edit?.slot ?? item.seconds, into = item.into?.[0] ?? 0;
  let drawn: number | null = null; // how far through the move the canvas shows
  let still: CanvasImageSource | null | undefined; // the still picture, once a frame couldn't be drawn
  return {
    kind: 'video',
    async next(local) {
      if (still !== undefined) return still;
      const k = to && from && long > 0 ? Math.min(1, Math.max(0, (into + local) / long)) : 0;
      if (k === drawn) return canvas; // a still view, or held at the end: drawn once
      try {
        stage.look(to && from ? viewBetween(from, to, k) : from);
        await stage.settled();
        if (stage.lost) throw new Error('The graphics card took the picture back');
      } catch {
        still = await picture(file, path, false, edit, { width, height }).catch(() => null);
        return still;
      }
      drawn = k;
      return canvas;
    },
    done,
  };
}

// How far `t` is from frame `a` to the next frame `b` (0 to 1; 0 when they're the same frame).
export function between(t: number, a: number, b: number): number {
  return b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 0;
}

// Draws one frame: the clip's picture fitted on black (a card on grey), then the text (EX-30).
// `shots`: a collage's videos' frames now, in its pictures' places.
// `pics`: the title's equations drawn (`titlePictures`), the rest as plain text.
// `insets` (AS-22, AS-25): the inset clips of the moment, bottom to top, each drawn in its box over the picture, under the text.
function paint(g: CanvasRenderingContext2D, width: number, height: number, look: Ready | null, shot: CanvasImageSource | null, text: TextNow | null, pics: Pics, shots?: (CanvasImageSource | null)[], insets: Inset[] = []) {
  g.fillStyle = look?.kind === 'card' ? '#e9e9e9' : '#000000';
  g.fillRect(0, 0, width, height);
  if (look?.kind === 'card') card(g, look.text, width, height, look.find);
  else if (look?.kind === 'pics') {
    const pics = shots ? look.pics.map((pic, i) => (shots[i] as Drawable | null) ?? pic) : look.pics;
    if (look.collage) collage(g, pics, width, height, look.boxes);
    else if (pics[0]) fit(g, pics[0], 0, 0, width, height);
  }
  else if (shot) fit(g, shot as Drawable, 0, 0, width, height);
  for (const inset of insets) drawInset(g, width, height, inset);
  if (text?.title.length) drawTitle(g, text.title, pics, width, height);
  if (text?.lines.length) drawSub(g, text.lines, width, height);
}

// AS-22: an inset clip in its box (lib/collage.ts `insetBox`): black behind it, the picture fitted inside, a thin white
// edge, as the timeline's preview draws it. A file that can't be read is its grey card with its name.
type Inset = { look: Ready | null; shot: CanvasImageSource | null; box: Box };
function drawInset(g: CanvasRenderingContext2D, width: number, height: number, { look, shot, box }: Inset) {
  if (!look) return;
  const [x, y, w, h] = [box.x * width, box.y * height, box.w * width, box.h * height].map(Math.round);
  g.fillStyle = look.kind === 'card' ? '#e9e9e9' : '#000000';
  g.fillRect(x, y, w, h);
  const pic = look.kind === 'pics' ? look.pics[0] : look.kind === 'video' ? (shot as Drawable | null) : null;
  if (pic) fit(g, pic, x, y, w, h);
  else if (look.kind === 'card') {
    g.save();
    g.translate(x, y);
    card(g, look.text, w, h);
    g.restore();
  }
  g.lineWidth = Math.max(2, Math.round(Math.min(width, height) / 270));
  g.strokeStyle = '#ffffff';
  g.strokeRect(x, y, w, h);
}

const TONES: Record<Tone, string> = { said: '#ffffff', lit: '#ffd166', later: '#9a9a9a' }; // as the timeline's preview

type Pics = Map<string, TexPicture>;
const titleSize = (width: number, height: number) => Math.round(Math.min(width, height) / 26);

// The titles' equations as pictures at the title's size (EQ-2), made before the first frame so drawing stays quick;
// one that can't be drawn isn't in the map, and shows as plain text (lib/plaintex.ts).
function titlePictures(text: VideoText | null, width: number, height: number): Promise<Pics> {
  const texs = text?.titles.flatMap((x) => x.parts.flatMap((p) => ('tex' in p ? [p.tex] : []))) ?? [];
  return texs.length ? texPictures(texs, titleSize(width, height)).catch(() => new Map()) : Promise.resolve(new Map());
}

// A title's pieces: its words and equations, `space` when a space comes before it. Lines break only at a space.
type Piece = { text: string; pic: TexPicture | null; space: boolean };
function pieces(parts: Part[], pics: Pics): Piece[] {
  const out: Piece[] = [];
  let space = false;
  for (const p of parts) {
    if ('tex' in p) {
      out.push({ text: plainTex(p.tex), pic: pics.get(p.tex) ?? null, space });
      space = false;
      continue;
    }
    for (const bit of p.text.split(/(\s+)/)) {
      if (/^\s/.test(bit)) space = true;
      else if (bit) out.push({ text: bit, pic: null, space }), (space = false);
    }
  }
  if (out[0]) out[0].space = false;
  return out;
}

// The on-screen text at the top, dark on a light band, at most two lines (as the preview's title, SB-26); its
// equations drawn as Review draws them (EQ-2), a band as tall as its tallest one. Too long: the second line ends in …
function drawTitle(g: CanvasRenderingContext2D, parts: Part[], pics: Pics, width: number, height: number) {
  const short = Math.min(width, height);
  const size = titleSize(width, height);
  g.font = `600 ${size}px Inter, system-ui, sans-serif`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  const room = width * 0.8;
  const space = g.measureText(' ').width;
  // A picture wider than the room, or taller than three lines (a matrix), is drawn smaller; a piece's height counts
  // only for pictures.
  const box = (p: Piece) => {
    if (!p.pic) return { w: g.measureText(p.text).width, h: 0 };
    const k = Math.min(1, room / p.pic.width, (size * 3) / p.pic.height);
    return { w: p.pic.width * k, h: p.pic.height * k };
  };
  const all = pieces(parts, pics);
  if (!all.some((p) => p.pic)) return drawLines(g, wrap(partsText(parts), room, (s) => g.measureText(s).width, 2), size, short, width);
  const lines: Piece[][] = [];
  const widthOf = (line: Piece[]) => line.reduce((sum, p, i) => sum + (i && p.space ? space : 0) + box(p).w, 0);
  // Words joined with no space (an equation and its comma) stay on one line.
  const words: Piece[][] = [];
  for (const p of all) (p.space || !words.length ? words.push([p]) : words[words.length - 1].push(p));
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last && widthOf([...last, ...word]) <= room) last.push(...word);
    else lines.push([...word]);
  }
  if (lines.length > 2) lines.splice(2, Infinity), lines[1].push({ text: '…', pic: null, space: false });
  const top = Math.round(short * 0.06);
  let y = top;
  for (const line of lines) {
    const step = Math.max(size * 1.35, ...line.map((p) => box(p).h + size * 0.2));
    const w = widthOf(line) + size;
    g.fillStyle = 'rgba(255, 255, 255, 0.92)';
    g.fillRect(width / 2 - w / 2, y, w, step);
    let x = width / 2 - w / 2 + size / 2;
    line.forEach((p, i) => {
      if (i && p.space) x += space;
      const b = box(p);
      if (p.pic) g.drawImage(p.pic.pic, x, y + step / 2 - b.h / 2, b.w, b.h);
      else (g.fillStyle = '#111111'), g.fillText(p.text, x, y + step / 2);
      x += b.w;
    });
    y += step;
  }
}

// Plain lines of the title (no equation drawn), centred, as before EQ-2.
function drawLines(g: CanvasRenderingContext2D, lines: string[], size: number, short: number, width: number) {
  g.textAlign = 'center';
  const step = size * 1.35;
  const top = Math.round(short * 0.06);
  lines.forEach((line, i) => {
    const y = top + i * step + step / 2;
    const w = g.measureText(line).width + size;
    g.fillStyle = 'rgba(255, 255, 255, 0.92)';
    g.fillRect(width / 2 - w / 2, y - step / 2, w, step);
    g.fillStyle = '#111111';
    g.fillText(line, width / 2, y);
  });
}

// The subtitle at the foot, white on a dark band, like a video player's; each word in its tone. Its lines are already
// broken (lib/subtitles.ts `toLines`); a line too wide for the frame (upright) makes the text smaller.
function drawSub(g: CanvasRenderingContext2D, lines: { word: string; tone: Tone }[][], width: number, height: number) {
  const short = Math.min(width, height);
  const room = width * 0.88;
  let size = Math.round(short / 22);
  g.font = `500 ${size}px Inter, system-ui, sans-serif`;
  const texts = lines.map((line) => line.map((w) => w.word).join(' '));
  const widest = Math.max(...texts.map((t) => g.measureText(t).width));
  if (widest > room) size = Math.floor((size * room) / widest);
  g.font = `500 ${size}px Inter, system-ui, sans-serif`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  const space = g.measureText(' ').width;
  const step = size * 1.35;
  const bottom = height - Math.round(short * 0.07);
  lines.forEach((line, i) => {
    const y = bottom - (lines.length - 1 - i) * step - step / 2;
    const w = g.measureText(texts[i]).width;
    g.fillStyle = 'rgba(0, 0, 0, 0.72)';
    g.fillRect(width / 2 - w / 2 - size / 2, y - step / 2, w + size, step);
    let x = width / 2 - w / 2;
    for (const word of line) {
      g.fillStyle = TONES[word.tone];
      g.fillText(word.word, x, y);
      x += g.measureText(word.word).width + space;
    }
  });
}

// One moment for the preview, drawn as the video draws it (a video clip shows its first frame).
// A call that ends after a newer one for the same canvas draws nothing (two clips clicked quickly).
const latest = new WeakMap<HTMLCanvasElement, number>();
export async function frame(dir: FileSystemDirectoryHandle, p: Plan, t: number, canvas: HTMLCanvasElement, text: VideoText | null): Promise<void> {
  const call = (latest.get(canvas) ?? 0) + 1;
  latest.set(canvas, call);
  const items = p.video[0] ?? [];
  const i = itemAt(items, t);
  const look = i >= 0 ? await ready(dir, p.media.get(items[i].name)!, items[i], false, { missing: new Set(), stills: new Set() }) : null;
  const overs: Inset[] = [];
  for (const track of p.insets ?? []) {
    const j = itemAt(track, t);
    const over = j >= 0 ? await ready(dir, p.media.get(track[j].name)!, track[j], false, { missing: new Set(), stills: new Set() }) : null;
    if (over) overs.push({ look: over, shot: null, box: track[j].box! });
  }
  const pics = await titlePictures(text, canvas.width, canvas.height);
  const g = canvas.getContext('2d')!;
  if (latest.get(canvas) === call) paint(g, canvas.width, canvas.height, look, null, text && textAt(text, t), pics, undefined, overs);
  for (const l of [look, ...overs.map((o) => o.look)]) if (l?.kind === 'pics') l.pics.forEach((pic) => pic && free(pic));
}

// AS-21: a repeating clip's sound, round and round from `from` (a sample) for `seconds`, as its picture goes.
function again(once: Float32Array, from: number, seconds: number): Float32Array {
  const out = new Float32Array(once.length ? Math.round(seconds * RATE) : 0);
  for (let i = 0; i < out.length; i++) out[i] = once[(from + i) % once.length];
  return out;
}

// The voice-over (and, if asked, the videos' own sound, quieter) on one mono track as long as the video.
async function mix(dir: FileSystemDirectoryHandle, p: Plan, sound: boolean): Promise<Float32Array<ArrayBuffer>> {
  const out = new Float32Array(Math.ceil(p.total * RATE));
  const decode = decoder(RATE);
  const put = (samples: Float32Array, start: number, seconds: number, gain: number) => {
    const at = Math.round(start * RATE);
    const n = Math.min(samples.length, Math.round(seconds * RATE), out.length - at);
    for (let i = 0; i < n; i++) out[at + i] += samples[i] * gain;
  };
  let voice: FileSystemDirectoryHandle | null = null;
  for (const item of p.audio) {
    const source = p.media.get(item.name);
    if (source?.kind !== 'take') continue;
    try {
      voice ??= await subdir(dir, 'voice');
      const file = await readFile(voice, `row-${source.id}.webm`);
      put(cleaned(await decode(await file.arrayBuffer()), await readTake(voice, source.id), RATE), item.start, item.seconds, 1);
    } catch {
      // A take that can't be read is silent: its row still plays for its time.
    }
  }
  if (sound) {
    for (const item of p.video[0] ?? []) {
      const source = p.media.get(item.name);
      if (source?.kind !== 'copy' || !source.video) continue;
      try {
        const file = await assetFile(dir, source.path);
        if (!file || item.edit?.muted) continue;
        const once = edited(await decode(await file.arrayBuffer()), item.edit), from = Math.round((item.into?.[0] ?? 0) * RATE);
        put(item.edit?.repeats ? again(once, from, item.seconds) : once.subarray(from), item.start, item.seconds, 0.5);
      } catch {
        // No sound in it, or one the browser can't read.
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i]));
  return out;
}

// A video's own sound as its edit says (AS-5): the cut, then the speed at its pitch (lib/stretch.ts); backwards, none.
function edited(samples: Float32Array, edit: ClipEdit | undefined): Float32Array {
  if (!edit) return samples;
  if (edit.reversed) return new Float32Array(0);
  const raw = samples.length / RATE;
  const cut = samples.subarray(Math.round(Math.min(edit.from ?? 0, raw) * RATE), Math.round(Math.min(edit.to ?? raw, raw) * RATE));
  const speed = speedOf(edit, raw);
  return speed === 1 ? cut : stretch([cut], RATE, speed)[0];
}

type Codecs = { mp4: boolean; video: 'avc' | 'vp9' | 'vp8'; audio: 'aac' | 'opus' };
// `hardware`: the encoder is asked to use the graphics card (PB-6); without it the browser chooses.
export type Try = Codecs & { hardware: boolean };
type Kind = Try & { format: () => import('mediabunny').OutputFormat };

// The order formats are tried in: MP4 (H.264, with AAC or Opus) first, else WebM (VP9 or VP8, Opus), each first on
// the graphics card, then as the browser chooses (PB-6: a card that says yes can still fail, and some have none).
export function tries(): Try[] {
  const codecs: Codecs[] = [
    { mp4: true, video: 'avc', audio: 'aac' },
    { mp4: true, video: 'avc', audio: 'opus' },
    { mp4: false, video: 'vp9', audio: 'opus' },
    { mp4: false, video: 'vp8', audio: 'opus' },
  ];
  return codecs.flatMap((c) => [{ ...c, hardware: true }, { ...c, hardware: false }]);
}

// The encoder's options for `kind`: the graphics card asked for, or nothing said (the browser's own choice).
const accel = (kind: Try) => (kind.hardware ? { hardwareAcceleration: 'prefer-hardware' as const } : {});

// The format this computer can make, in the order of `tries`. A browser can say yes to an encoder and then fail on
// the first frame (real Chrome's AAC, a hardware H.264), so each is tried on a few black frames and a tenth of a
// second of silence before the video is made with it.
async function pickFormat(width: number, height: number, bitrate: number, fps: number): Promise<Kind | null> {
  const m = await import('mediabunny');
  const mp4 = () => new m.Mp4OutputFormat({ fastStart: 'in-memory' });
  const webm = () => new m.WebMOutputFormat();
  for (const t of tries()) {
    const kind: Kind = { ...t, format: t.mp4 ? mp4 : webm };
    if (!(await m.canEncodeVideo(kind.video, { width, height, bitrate, ...accel(kind) }))) continue;
    if (!(await m.canEncodeAudio(kind.audio, { numberOfChannels: 1, sampleRate: RATE, bitrate: AUDIO_BITS }))) continue;
    if (await encodes(m, kind, width, height, bitrate, fps)) return kind;
  }
  return null;
}

// Whether `kind` really makes a file here: three black frames and a little silence, thrown away.
async function encodes(m: typeof import('mediabunny'), kind: Kind, width: number, height: number, bitrate: number, fps: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d', { alpha: false })!.fillRect(0, 0, width, height);
  const output = new m.Output({ format: kind.format(), target: new m.BufferTarget() });
  const picture = new m.CanvasSource(canvas, { codec: kind.video, bitrate, keyFrameInterval: 2, ...accel(kind) });
  const sound = new m.AudioBufferSource({ codec: kind.audio, bitrate: AUDIO_BITS });
  output.addVideoTrack(picture, { frameRate: fps });
  output.addAudioTrack(sound);
  try {
    await output.start();
    for (let f = 0; f < 3; f++) await picture.add(f / fps, 1 / fps);
    await sound.add(new AudioBuffer({ length: RATE / 10, numberOfChannels: 1, sampleRate: RATE }));
    await output.finalize();
    return true;
  } catch {
    await output.cancel().catch(() => {});
    return false;
  }
}

// PB-10: the frames are made one after another in promises that are mostly done already, so nothing else ran until
// the video was finished (Kiva's export: 305 frozen frames of about 200 ms, 60 of its 85 s). Every 16 ms the page gets
// a turn to draw and answer clicks. Gives the time it came back.
const BREATH = 16;
const breathe = (): Promise<number> =>
  new Promise((resolve) => {
    const port = new MessageChannel(); // a task, not a microtask; setTimeout would wait at least 4 ms
    port.port1.onmessage = () => (port.port1.close(), resolve(performance.now()));
    port.port2.postMessage(null);
  });

// `stills`: videos the browser couldn't decode (a phone's HEVC, say), shown as their first frame.
export type Made = { video: Blob; mp4: boolean; missing: string[]; stills: string[] };

// Makes the video. `progress` gets 0 to 1; `stopped` is asked between frames and ends it with null.
async function makeVideoNow(dir: FileSystemDirectoryHandle, p: Plan, how: VideoHow, shape: Shape, text: VideoText | null,
  progress: (done: number) => void, stopped: () => boolean): Promise<Made | null> {
  const m = await import('mediabunny');
  const size = videoFrame(how, shape);
  const fps = videoFps(how);
  if (!size || !fps) throw new Error('The frame size or rate is not one the video can be made at.');
  const { width, height } = size;
  const bitrate = videoBits(how, size);
  const kind = await pickFormat(width, height, bitrate, fps);
  if (!kind) throw new Error("This browser can't make a video (no WebCodecs encoder for MP4 or WebM).");
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d', { alpha: false })!;
  const output = new m.Output({ format: kind.format(), target: new m.BufferTarget() });
  const picture = new m.CanvasSource(canvas, { codec: kind.video, bitrate, keyFrameInterval: 2, ...accel(kind) });
  const sound = new m.AudioBufferSource({ codec: kind.audio, bitrate: AUDIO_BITS });
  output.addVideoTrack(picture, { frameRate: fps });
  output.addAudioTrack(sound);
  const trouble: Trouble = { missing: new Set(), stills: new Set() };
  const items = p.video[0] ?? [];
  const samples = await mix(dir, p, how.sound);
  const pics = await titlePictures(text, width, height);
  await output.start();
  const frames = Math.max(1, Math.round(p.total * fps));
  let current = -1;
  let look: Ready | null = null;
  const done = (l: Ready | null) => {
    if (l?.kind === 'video') l.done();
    if (l?.kind === 'pics') {
      l.pics.forEach((pic) => pic && free(pic));
      l.videos?.forEach((v) => v?.done());
    }
  };
  const letGo = () => (done(look), (look = null));
  // AS-22: each inset track's clip of the moment (AS-25: a track for each place), read and played as the picture track's are.
  const overs = (p.insets ?? []).map((items) => ({ items, now: -1, look: null as Ready | null }));
  const letGoOver = (o?: (typeof overs)[number]) => { for (const x of o ? [o] : overs) { done(x.look); x.look = null; } };
  let sent = 0; // seconds of sound given to the encoder, kept about a second ahead of the picture
  let breath = performance.now();
  try {
    for (let f = 0; f < frames; f++) {
      if (stopped()) {
        await output.cancel();
        return null;
      }
      const t = f / fps;
      const i = itemAt(items, t);
      if (i !== current) {
        letGo();
        current = i;
        if (i >= 0) look = await ready(dir, p.media.get(items[i].name)!, items[i], true, trouble, fps, { width, height });
      }
      const local = i >= 0 ? t - items[i].start : 0;
      const shot = look?.kind === 'video' ? await look.next(local) : null;
      const shots = look?.kind === 'pics' && look.videos ? await Promise.all(look.videos.map((v) => v?.next(local) ?? null)) : undefined;
      const drawn: Inset[] = [];
      for (const o of overs) {
        const j = itemAt(o.items, t);
        if (j !== o.now) {
          letGoOver(o);
          o.now = j;
          if (j >= 0) o.look = await ready(dir, p.media.get(o.items[j].name)!, o.items[j], true, trouble, fps, { width, height });
        }
        if (o.look) drawn.push({ look: o.look, shot: o.look.kind === 'video' ? await o.look.next(t - o.items[j].start) : null, box: o.items[j].box! });
      }
      paint(g, width, height, look, shot, text && textAt(text, t), pics, shots, drawn);
      await picture.add(t, 1 / fps);
      while (sent < Math.min(p.total, t + 1)) {
        const from = Math.round(sent * RATE);
        const to = Math.min(samples.length, from + RATE);
        if (to <= from) break;
        const buffer = new AudioBuffer({ length: to - from, numberOfChannels: 1, sampleRate: RATE });
        buffer.copyToChannel(samples.subarray(from, to), 0);
        await sound.add(buffer);
        sent = to / RATE;
      }
      if (f % 15 === 0) progress(f / frames);
      if (performance.now() - breath > BREATH) breath = await breathe();
    }
    letGo();
    letGoOver();
    await output.finalize();
  } catch (e) {
    letGo();
    letGoOver();
    if (output.state !== 'canceled' && output.state !== 'finalized') await output.cancel().catch(() => {});
    throw e;
  }
  progress(1);
  const buffer = (output.target as InstanceType<typeof m.BufferTarget>).buffer!;
  return { video: new Blob([buffer], { type: kind.mp4 ? 'video/mp4' : 'video/webm' }), mp4: kind.mp4, missing: [...trouble.missing], stills: [...trouble.stills] };
}
export const makeVideo = sensed('build: video', makeVideoNow, (_, p) => ({ seconds: Math.round(p.total) }));

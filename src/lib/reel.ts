// The video's clips read from the folder and stepped through frame by frame (SB-3): out of lib/video.ts (EX-36), which
// paints and encodes them. `Reel` is shared by the file (`makeVideo`) and the preview's Play (`playLive`).

import { isSplat, isVideo } from './filekinds';
import type { Plan, Source, Item } from './editxml';
import { assetFile } from './folder';
import { free, picture, type Drawable } from './editmedia';
import { clearVideo } from './frames';
import { looped, sourceTime, speedOf, type ClipEdit } from './clipedit';
import { viewBetween } from './splatview';
import { cropped } from './warp';
import type { Box } from './collage';

// The clip on the picture track at `t`, or -1 (before the first, after the last, or a gap).
export function itemAt(items: Item[], t: number): number {
  for (let i = items.length - 1; i >= 0; i--) if (items[i].start <= t + 1e-6) return t < items[i].start + items[i].seconds - 1e-6 ? i : -1;
  return -1;
}

// What a clip shows, ready to draw: pictures (one, or a collage's, whose videos play: `videos`), a card, or a video
// playing.
type Playing = { kind: 'video'; clear?: boolean; next: (local: number) => Promise<CanvasImageSource | null>; done: () => void };
export type Ready =
  | { kind: 'pics'; pics: (Drawable | null)[]; collage: boolean; videos?: (Playing | null)[]; boxes?: Box[]; clear?: boolean } // `clear`: a see-through video's still (DR-3b)
  | { kind: 'card'; text: string; find?: string[] }
  | Playing;
// What went wrong reading the media: files that can't be read (`missing`), and videos the browser can't decode, so
// they show still, or as a card with their name if not even a still can be had (`stills`).
export type Trouble = { missing: Set<string>; stills: Set<string> };

// Reads a clip's media from the folder. A file that can't be read is a card with its name (and named in `missing`).
export async function ready(dir: FileSystemDirectoryHandle, source: Source, item: Item, playing: boolean, trouble: Trouble, fps = 30, most = { width: 1920, height: 1920 }): Promise<Ready> {
  // (A video that won't decode is named in `stills` alone, even when it falls back to a card.)
  const lost = (path: string): Ready => (trouble.stills.has(path) || trouble.missing.add(path), { kind: 'card', text: path.split('/').at(-1) || path });
  const one = async (path: string, last = false, edit?: ClipEdit) => {
    const file = await assetFile(dir, path).catch(() => null);
    if (!file) return null;
    return await picture(file, path, last, edit, most, true).catch(() => null); // a picture with its turn and crop (AS-6)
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
      // DR-3b: a see-through video's still says so, for a clip on top drawn with no box (lib/video.ts `drawInset`).
      const file = pic && source.video && /\.webm$/i.test(source.path) ? await assetFile(dir, source.path).catch(() => null) : null;
      return pic ? { kind: 'pics', pics: [pic], collage: false, clear: !!file && (await clearVideo(file)) } : lost(source.path);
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
    return { track, end, step, clear: await track.canBeTransparent() };
  };
  const { track, end, step, clear } = await ready().catch((e) => {
    input.dispose();
    throw e;
  });
  const sink = new CanvasSink(track, { poolSize: 2, alpha: clear }); // DR-3b: a see-through video keeps it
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
    clear,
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
          const g = mixed.getContext('2d', { alpha: clear })!;
          // DR-3b: see-through frames are each drawn by their share and added up; solid ones as before, one over the other.
          if (clear) (g.clearRect(0, 0, c.width, c.height), (g.globalAlpha = 1 - w));
          g.drawImage(c, 0, 0);
          if (clear) g.globalCompositeOperation = 'lighter';
          g.globalAlpha = w;
          g.drawImage(after.canvas, 0, 0, c.width, c.height);
          [g.globalAlpha, g.globalCompositeOperation] = [1, 'source-over'];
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

// The video's frames in order (SB-3), shared by the file (`makeVideo`) and the preview's Play (`playLive`, EX-36):
// each `step` moves on one frame, reading each clip's media at its cut and letting the last go, and gives what the
// frame shows, for lib/video.ts to paint. Play steps through the frames it is late for without painting them, so
// videos stay on time. Only the first step may start a clip part way in (Play from a block, `partWay`).
export type Frame = { look: Ready | null; shot: CanvasImageSource | null; shots?: (CanvasImageSource | null)[]; insets: Inset[] };
export type Inset = { look: Ready | null; shot: CanvasImageSource | null; box: Box };
export class Reel {
  private main: Track;
  private overs: Track[];
  private first = true;
  private closed = false;
  constructor(private dir: FileSystemDirectoryHandle, private p: Plan, private trouble: Trouble, private fps: number,
    private size: { width: number; height: number }) {
    this.main = { items: p.video[0] ?? [], now: -1, look: null, start: 0 };
    // AS-22: each inset track's clip of the moment (AS-25: a track for each place), read and played as the picture track's are.
    this.overs = (p.insets ?? []).map((items) => ({ items, now: -1, look: null, start: 0 }));
  }
  // The clip of track `k` at `t`, read at its cut.
  private async at(k: Track, t: number): Promise<number> {
    const j = itemAt(k.items, t);
    if (j !== k.now) {
      done(k.look);
      k.look = null;
      k.now = j;
      if (j >= 0) {
        const item = k.items[j], source = this.p.media.get(item.name)!, late = this.first ? t - item.start : 0;
        const from = late > 0 ? partWay(item, late, source.kind === 'collage' ? source.paths.length : 1) : item;
        k.start = from.start;
        const look = await ready(this.dir, source, from, true, this.trouble, this.fps, this.size);
        if (this.closed) done(look); // stopped while it was read (Play's Stop)
        else k.look = look;
      }
    }
    return j;
  }
  async step(t: number): Promise<Frame> {
    const i = await this.at(this.main, t);
    const look = i >= 0 ? this.main.look : null, local = t - this.main.start;
    const shot = look?.kind === 'video' ? await look.next(local) : null;
    const shots = look?.kind === 'pics' && look.videos ? await Promise.all(look.videos.map((v) => v?.next(local) ?? null)) : undefined;
    const insets: Inset[] = [];
    for (const o of this.overs) {
      const j = await this.at(o, t);
      if (o.look) insets.push({ look: o.look, shot: o.look.kind === 'video' ? await o.look.next(t - o.start) : null, box: o.items[j].box! });
    }
    this.first = false;
    return { look, shot, shots, insets };
  }
  close() {
    this.closed = true;
    for (const k of [this.main, ...this.overs]) {
      done(k.look);
      k.look = null;
      k.now = -1;
    }
  }
}
type Track = { items: Item[]; now: number; look: Ready | null; start: number };
const done = (l: Ready | null) => {
  if (l?.kind === 'video') l.done();
  if (l?.kind === 'pics') {
    l.pics.forEach((pic) => pic && free(pic));
    l.videos?.forEach((v) => v?.done());
  }
};
// A clip started `late` seconds in: what has played of it is added to `into` (each collage place's, too).
function partWay(item: Item, late: number, places: number): Item {
  const into = Array.from({ length: places }, (_, i) => (item.into?.[i] ?? 0) + late);
  return { ...item, start: item.start + late, seconds: Math.max(0, item.seconds - late), into };
}


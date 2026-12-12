// A video played backwards, smoothly (Kiva, 2026-12-10: sped up and reversed, clips were "chunky"). Browsers can't
// play backwards, and stepping a paused element back a frame at a time made it decode from the last key frame for
// every frame shown. Here the file is decoded forwards by Mediabunny (already the export's decoder) in a worker
// (backwards.worker.ts), one stretch between two key frames at a time, ahead of the playhead going back, at the size
// it is shown; `frame(t)` hands over the frame at `t` seconds into the file, or null while its stretch is still being
// decoded (the caller keeps what it last drew).

import { sample } from './sense';
import { watched } from './newversion';

export type Backwards = {
  /** The frame at `t` seconds into the file (the last one starting at or before it), or null while it's coming. */
  frame(t: number): ImageBitmap | null;
  /** Keep the frames around `t` decoded too (the cut's end, where a loop goes back to). */
  warm(t: number): void;
  close(): void;
};
// The worker's messages. `decode` decodes stretch k from its key frame up to `hi` (seconds into the file) and hands
// over only the frames from `lo` on (and the one just before, which is on show at `lo`).
export type Ask = { kind: 'open'; file: Blob; width: number } | { kind: 'decode'; k: number; gap: number; lo: number; hi: number };
export type Answer = { kind: 'keys'; keys: number[] | null; length: number } | { kind: 'frames'; k: number; frames: Frame[] };
type Frame = { at: number; image: ImageBitmap };
type Decode = (k: number, gap: number, lo: number, hi: number) => Promise<Frame[]>;

// Opens `url` (a blob URL) for playing backwards, decoded `width` px wide at most (never wider than the file).
// Null when the browser can't decode it: the caller steps the element back as before.
export async function backwards(url: string, width: number): Promise<Backwards | null> {
  const worker = watched(new Worker(new URL('./backwards.worker.ts', import.meta.url), { type: 'module' }));
  const asks = new Map<number, (frames: Frame[]) => void>();
  let opened!: (keys: number[] | null) => void, length = Infinity;
  const keys = new Promise<number[] | null>((resolve) => (opened = resolve));
  worker.onmessage = (e: MessageEvent<Answer>) => {
    const a = e.data;
    if (a.kind === 'keys') return ((length = a.length || Infinity), opened(a.keys));
    asks.get(a.k)?.(a.frames);
    asks.delete(a.k);
  };
  worker.onerror = () => {
    opened(null);
    for (const done of asks.values()) done([]); // a decode on its way ends empty, not never
    asks.clear();
  };
  try {
    worker.postMessage({ kind: 'open', file: await (await fetch(url)).blob(), width } satisfies Ask);
  } catch {
    opened(null);
  }
  const starts = await keys;
  if (!starts?.length) {
    worker.terminate();
    return null;
  }
  return chunked(starts, length, (k, gap, lo, hi) => {
    const from = performance.now();
    return new Promise<Frame[]>((resolve) => {
      asks.set(k, resolve);
      worker.postMessage({ kind: 'decode', k, gap, lo, hi } satisfies Ask);
    }).then((frames) => {
      // Sensor: one stretch (or part of one) decoded: `ms` from asking to its frames, `decoded` the seconds of the
      // file decoded from its key frame, `kept` the frames handed over (the snowplough, 2026-12-11: 240 frames
      // from one key frame stood still for its whole row on Kiva's computer).
      sample('backwards: decode', Math.round(performance.now() - from), { decoded: round(Math.min(hi, length) - starts[k]), kept: frames.length }, 0);
      return frames;
    });
  }, () => worker.terminate());
}
const round = (s: number) => Math.round(s * 100) / 100;

// Opened before its player is made (the snowplough, 2026-12-11): the timeline opens the reversed clips of the two
// shots after the one on show (`early`), each by its path, and the player that comes to show one takes it (`taken`)
// rather than opening it again, so its decoding starts a shot sooner. One no longer coming is closed. It is opened as
// wide as the widest a player has asked for (a collage's tile is narrower: a wider one is fine, a narrower one isn't).
const opening = new Map<string, { width: number; made: Promise<Backwards | null> }>();
const given = new Set<string>(); // taken by a player while still in the list: not opened again
let widest = 0;
export function early(list: { name: string; url: string; at: number }[]): void {
  const names = new Set(list.map((x) => x.name));
  for (const [name, e] of opening) if (!names.has(name)) (void e.made.then((b) => b?.close()), opening.delete(name));
  for (const name of given) if (!names.has(name)) given.delete(name);
  const width = widest || Math.ceil((640 * (globalThis.devicePixelRatio || 1)) / 128) * 128;
  for (const x of list) {
    if (opening.has(x.name) || given.has(x.name)) continue;
    const made = backwards(x.url, width).catch(() => null);
    void made.then((b) => b?.warm(x.at));
    opening.set(x.name, { width, made });
  }
}
export function taken(name: string | undefined, width: number): Promise<Backwards | null> | null {
  widest = Math.max(widest, width);
  const e = name === undefined ? undefined : opening.get(name);
  if (!e || name === undefined) return null;
  opening.delete(name);
  given.add(name);
  if (e.width >= width) return e.made;
  void e.made.then((b) => b?.close());
  return null;
}

// The stretches (`starts`: where each begins, in seconds; `length`: the file's): which are decoded, which is being
// decoded, which to keep. `decode(k, gap, lo, hi)` gives stretch k's frames from `lo` to `hi`, in order, at most one
// every `gap` seconds of the file (sped up, a screen shows only about 60 a second: the rest are decoded but never drawn
// or handed over). Apart from the worker so a test can drive it.
//
// A long stretch is handed over a part at a time, from its end back (the snowplough, 2026-12-11: one key frame in
// 8 s, so 240 frames were made into pictures before the first, the last, could show). A part is the playhead's next
// few seconds (`AHEAD`, longer when it goes back fast or the decoder is slow); each part is decoded from the key frame
// again, but only its own frames are made into pictures, and the next part is asked for before the playhead gets there.
const SCREEN = 60; // frames a second a screen shows
const AHEAD = 3; // s of playing a part covers, beside the time the last decode took
const SHORTEST = 1.5; // s of the file a part covers at least
type Chunk = { lo: number; hi: number; frames: Frame[] };
export function chunked(starts: number[], length: number, decode: Decode, dispose: () => void): Backwards {
  const chunks = new Map<number, Chunk>();
  let busy = false, now = -1, warmed = -1, warmAt = 0, closed = false;
  // How fast the playhead goes back (seconds of the file a second), and how long the last stretch took to decode (s):
  // a decoder slower than the playhead (a long stretch, 4×) skips to where the playhead will be when it's done, so the
  // picture keeps moving rather than waiting on a stretch already gone by (Kiva, 2026-12-10: "stuck at the start").
  let rate = 1, took = 0, seen: { t: number; wall: number } | null = null;
  // The stretch `t` is in: the last that starts at or before it.
  const of = (t: number) => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= t + 0.001) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const end = (k: number) => Math.min(starts[k + 1] ?? Infinity, length);
  const span = () => Math.max(SHORTEST, rate * (AHEAD + took));
  // Played backwards, the stretch next is the one before (`now - 1`); the one just after stays for a jitter of the
  // clock, and the warm one for a loop.
  const wanted = (k: number) => !closed && k >= 0 && ((now >= 0 && k >= now - 3 && k <= now + 1) || k === warmed);
  const drop = (k: number) => {
    for (const f of chunks.get(k)?.frames ?? []) f.image.close();
    chunks.delete(k);
  };
  // What stretch k still needs for a playhead at `t` (going back): the part up to `t` (or up to the part already
  // there, once the playhead is near its start), or nothing.
  function need(k: number, t: number): { lo: number; hi: number } | null {
    const own = chunks.get(k), top = Math.min(end(k), t + 0.25); // a little after, for a jitter of the clock
    let hi: number;
    if (!own || t > own.hi + 0.05) hi = top; // none, or the playhead is past its top (a seek, a longer cut): anew
    else if (own.lo > starts[k] + 0.001 && t - rate * (took + 0.5) < own.lo) hi = own.lo; // the part before, in time
    else return null;
    // The file's length unknown, a part from the end can't be told: the whole stretch, as before parts.
    return { lo: Number.isFinite(hi) ? Math.max(starts[k], hi - span()) : starts[k], hi };
  }
  async function pump() {
    if (busy || closed) return;
    // The order: the stretch on show (or, behind, the one the playhead will be in once it is decoded), then the one
    // before it in the file (played next), then the warm one.
    let todo: [number, number][] = [[warmed, warmAt]];
    if (now >= 0 && seen) {
      const ahead = seen.t - rate * took, at = !chunks.has(now) ? Math.max(now - 2, of(ahead)) : now;
      todo = [[at, at === now ? seen.t : Math.max(ahead, starts[at])], [at - 1, end(at - 1)], ...todo];
    }
    let k = -1, part: { lo: number; hi: number } | null = null;
    for (const [x, t] of todo) if (wanted(x) && (part = need(x, t))) { k = x; break; }
    if (!part) return;
    busy = true;
    const began = performance.now();
    const frames = await decode(k, rate / SCREEN, part.lo, part.hi).catch(() => [] as Frame[]);
    took = (performance.now() - began) / 1000;
    busy = false;
    const old = chunks.get(k), lo = part.lo <= starts[k] + 0.001 ? starts[k] : part.lo;
    if (!wanted(k)) for (const f of frames) f.image.close();
    else if (!frames.length) chunks.set(k, { lo: starts[k], hi: Infinity, frames: old?.frames ?? [] }); // undecodable: not asked again
    else if (old && part.hi <= old.lo + 0.001) {
      // The part before the one there: its frames go first (the one at the seam once).
      const last = frames.at(-1)!.at, after = old.frames.filter((f) => f.at > last + 0.0001);
      for (const f of old.frames) if (!after.includes(f)) f.image.close();
      chunks.set(k, { lo, hi: old.hi, frames: [...frames, ...after] });
    } else (drop(k), chunks.set(k, { lo, hi: part.hi, frames }));
    void pump();
  }
  return {
    frame(t) {
      const wall = performance.now();
      if (seen && wall - seen.wall > 0 && wall - seen.wall < 200 && t < seen.t) rate = 0.8 * rate + 0.2 * ((seen.t - t) / ((wall - seen.wall) / 1000));
      seen = { t, wall };
      const k = of(t);
      if (k !== now) {
        now = k;
        for (const x of [...chunks.keys()]) if (!wanted(x)) drop(x);
      }
      void pump();
      const own = chunks.get(k)?.frames;
      if (!own) return null;
      return own.findLast((f) => f.at <= t + 0.001)?.image ?? own[0]?.image ?? null;
    },
    warm(t) {
      warmAt = Math.min(t, length);
      warmed = of(warmAt);
      void pump();
    },
    close() {
      closed = true;
      for (const k of [...chunks.keys()]) drop(k);
      dispose();
    },
  };
}

// Draws a decoded frame on the canvas shown over the paused element (sized to the frame), and says so with a `frame`
// event (the timeline's stage copies it then: lib/shotstage.ts).
export function paint(out: HTMLCanvasElement, frame: ImageBitmap): void {
  if (out.width !== frame.width || out.height !== frame.height) [out.width, out.height] = [frame.width, frame.height];
  out.getContext('2d', { alpha: false })?.drawImage(frame, 0, 0);
  out.dispatchEvent(new Event('frame'));
}

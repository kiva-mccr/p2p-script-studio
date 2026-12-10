// A video played backwards, smoothly (Kiva, 2026-12-10: sped up and reversed, clips were "chunky"). Browsers can't
// play backwards, and stepping a paused element back a frame at a time made it decode from the last key frame for
// every frame shown. Here the file is decoded forwards by Mediabunny (already the export's decoder) in a worker
// (backwards.worker.ts), one stretch between two key frames at a time, ahead of the playhead going back, at the size
// it is shown; `frame(t)` hands over the frame at `t` seconds into the file, or null while its stretch is still being
// decoded (the caller keeps what it last drew).

export type Backwards = {
  /** The frame at `t` seconds into the file (the last one starting at or before it), or null while it's coming. */
  frame(t: number): ImageBitmap | null;
  /** Keep the frames around `t` decoded too (the cut's end, where a loop goes back to). */
  warm(t: number): void;
  close(): void;
};
// The worker's messages.
export type Ask = { kind: 'open'; file: Blob; width: number } | { kind: 'decode'; k: number; gap: number };
export type Answer = { kind: 'keys'; keys: number[] | null } | { kind: 'frames'; k: number; frames: Frame[] };
type Frame = { at: number; image: ImageBitmap };

// Opens `url` (a blob URL) for playing backwards, decoded `width` px wide at most (never wider than the file).
// Null when the browser can't decode it: the caller steps the element back as before.
export async function backwards(url: string, width: number): Promise<Backwards | null> {
  const worker = new Worker(new URL('./backwards.worker.ts', import.meta.url), { type: 'module' });
  const asks = new Map<number, (frames: Frame[]) => void>();
  let opened!: (keys: number[] | null) => void;
  const keys = new Promise<number[] | null>((resolve) => (opened = resolve));
  worker.onmessage = (e: MessageEvent<Answer>) => {
    const a = e.data;
    if (a.kind === 'keys') return opened(a.keys);
    asks.get(a.k)?.(a.frames);
    asks.delete(a.k);
  };
  worker.onerror = () => opened(null);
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
  return chunked(starts, (k, gap) => new Promise<Frame[]>((resolve) => {
    asks.set(k, resolve);
    worker.postMessage({ kind: 'decode', k, gap } satisfies Ask);
  }), () => worker.terminate());
}

// The stretches (`starts`: where each begins, in seconds): which are decoded, which is being decoded, which to keep.
// `decode(k, gap)` gives stretch k's frames, in order, at most one every `gap` seconds of the file (sped up, a screen
// shows only about 60 a second: the rest are decoded but never drawn or handed over). Apart from the worker so a test
// can drive it.
const SCREEN = 60; // frames a second a screen shows
export function chunked(starts: number[], decode: (k: number, gap: number) => Promise<Frame[]>, dispose: () => void): Backwards {
  const chunks = new Map<number, Frame[]>();
  let busy = false, now = -1, warmed = -1, closed = false;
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
  // Played backwards, the stretch next is the one before (`now - 1`); the one just after stays for a jitter of the
  // clock, and the warm one for a loop.
  const wanted = (k: number) => !closed && k >= 0 && ((now >= 0 && k >= now - 3 && k <= now + 1) || k === warmed);
  const drop = (k: number) => {
    for (const f of chunks.get(k) ?? []) f.image.close();
    chunks.delete(k);
  };
  async function pump() {
    if (busy || closed) return;
    // The order: the stretch on show (or, behind, the one the playhead will be in once it is decoded), then the one
    // before it in the file (played next), then the warm one.
    const at = now >= 0 && !chunks.has(now) && seen ? Math.max(now - 2, of(seen.t - rate * took)) : now;
    const k = (now >= 0 ? [at, at - 1, warmed] : [warmed]).find((x) => wanted(x) && !chunks.has(x));
    if (k === undefined) return;
    busy = true;
    const began = performance.now();
    const frames = await decode(k, rate / SCREEN).catch(() => [] as Frame[]);
    took = (performance.now() - began) / 1000;
    busy = false;
    if (wanted(k)) chunks.set(k, frames);
    else for (const f of frames) f.image.close();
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
      const own = chunks.get(k);
      if (!own) return null;
      return own.findLast((f) => f.at <= t + 0.001)?.image ?? own[0]?.image ?? null;
    },
    warm(t) {
      warmed = of(t);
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

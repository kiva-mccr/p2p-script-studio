// A video's frames as pictures (RL-1): the row's still, the Edit window's filmstrip and the export's video pictures, all
// decoded by Mediabunny's `CanvasSink` (already the export's and reversed clips' decoder) instead of seeking a hidden
// <video> and waiting for `seeked`, which on a busy page came before the frame (PB-7b). null when WebCodecs can't
// decode the file: the caller then seeks a <video> as before.

import { watched } from './newversion';

export type Frames = { duration: number; frames: (HTMLCanvasElement | null)[] };

// The frames at `times(duration)` (seconds; a time past the end gives the last frame), at the video's own size (as a
// <video> shows it, turned as the file says), or `width` px wide with its shape kept. Each frame is its own canvas
// (an OffscreenCanvas in a worker), kept by the caller.
export async function framesAt(file: Blob, times: (duration: number) => number[], width?: number, clear = false): Promise<Frames | null> {
  let input: import('mediabunny').Input | undefined;
  try {
    // Inside the try: a tab left open across a deploy can't load the old chunk, and the caller's <video> still works.
    const { Input, BlobSource, ALL_FORMATS, CanvasSink } = await import('mediabunny');
    input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) return null;
    const duration = await track.computeDuration();
    const first = await track.getFirstTimestamp();
    const end = Math.max(first, duration - 0.001);
    const sink = new CanvasSink(track, { poolSize: 0, width, alpha: clear && (await track.canBeTransparent()) });
    const frames: (HTMLCanvasElement | null)[] = [];
    // A time before the first frame gives none: it is asked for at the first frame's time instead.
    for await (const got of sink.canvasesAtTimestamps(times(duration).map((t) => Math.min(Math.max(t, first), end)))) {
      frames.push((got?.canvas as HTMLCanvasElement | undefined) ?? null);
    }
    return { duration, frames };
  } catch {
    return null;
  } finally {
    input?.dispose();
  }
}

// DR-3b: whether a video is see-through (a WebM that carries how solid each point is); false if unreadable.
export async function clearVideo(file: Blob): Promise<boolean> {
  let input: import('mediabunny').Input | undefined;
  try {
    const { Input, BlobSource, ALL_FORMATS } = await import('mediabunny');
    input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    return (await (await input.getPrimaryVideoTrack())?.canBeTransparent()) ?? false;
  } catch {
    return false;
  } finally {
    input?.dispose();
  }
}

// A video's length from its file's header, even one no decoder here can draw (Apple ProRes); null if unreadable.
export async function videoLength(file: Blob): Promise<number | null> {
  let input: import('mediabunny').Input | undefined;
  try {
    const { Input, BlobSource, ALL_FORMATS } = await import('mediabunny');
    input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    const seconds = await input.computeDuration();
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
  } catch {
    return null;
  } finally {
    input?.dispose();
  }
}

// One frame, and the video's length; null as for `framesAt`, or when no frame came.
export async function frameAt(file: Blob, time: (duration: number) => number, clear = false): Promise<{ frame: HTMLCanvasElement; duration: number } | null> {
  const got = await framesAt(file, (d) => [time(d)], undefined, clear);
  const frame = got?.frames[0];
  return got && frame ? { frame, duration: got.duration } : null;
}

export type StillsAsk = { file: Blob; at: number[]; width: number };
export type StillsGot = { stills: (ImageBitmap | null)[]; duration: number } | null;

// Small stills at `at` (seconds), `width` px wide, made in a worker (frames.worker.ts) so the page never draws a
// whole frame (AR-4: a 4K clip's filmstrip). null as for `framesAt`, or when the worker can't start. A page without
// WebCodecs gets null without asking: its workers have none either.
export async function stillsAt(file: Blob, at: number[], width: number): Promise<(ImageBitmap | null)[] | null> {
  return (await inWorker({ file, at, width }))?.stills ?? null;
}

// One small still at `at` seconds and the video's length (AS-14a: a video's picture in Images & files, Assets and
// Reuse a file, which drew a whole 4K frame on the page for each).
export async function stillAt(file: Blob, at: number, width: number): Promise<{ still: ImageBitmap; duration: number } | null> {
  const got = await inWorker({ file, at: [at], width });
  const still = got?.stills[0];
  return got && still ? { still, duration: got.duration } : null;
}

// One worker for every ask (AS-14a): starting one per video (and loading Mediabunny in each) made the first look
// through 276 videos 4 s slower than drawing them on the page. It stays while asks keep coming and goes after IDLE ms.
const IDLE = 5000;
type Shared = { worker: Worker; asks: Map<number, (got: StillsGot) => void>; idle?: ReturnType<typeof setTimeout> };
let shared: Shared | null = null;
let asked = 0;

function inWorker(ask: StillsAsk): Promise<StillsGot> {
  return new Promise((done) => {
    if (typeof VideoDecoder === 'undefined') return done(null);
    if (!shared) {
      let worker: Worker;
      try {
        worker = watched(new Worker(new URL('./frames.worker.ts', import.meta.url), { type: 'module' }));
      } catch {
        return done(null);
      }
      const mine: Shared = { worker, asks: new Map() };
      shared = mine;
      worker.onmessage = (e: MessageEvent<{ id: number; got: StillsGot }>) => {
        mine.asks.get(e.data.id)?.(e.data.got);
        mine.asks.delete(e.data.id);
        if (!mine.asks.size) mine.idle = setTimeout(() => shared === mine && !mine.asks.size && ((shared = null), worker.terminate()), IDLE);
      };
      // The worker broke (its file gone after a deploy, or it crashed): every ask still waiting gets null.
      worker.onerror = () => {
        if (shared === mine) shared = null;
        worker.terminate();
        mine.asks.forEach((then) => then(null));
        mine.asks.clear();
      };
    }
    clearTimeout(shared.idle);
    const id = ++asked;
    shared.asks.set(id, done);
    shared.worker.postMessage({ id, ...ask });
  });
}

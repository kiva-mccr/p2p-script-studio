// A video played backwards, smoothly (Kiva, 2026-12-10: sped up and reversed, clips were "chunky"). Browsers can't
// play backwards, and stepping a paused element back a frame at a time made it decode from the last keyframe for
// every frame shown. Here the file is decoded forwards by Mediabunny (already the export's decoder) in half-second
// chunks, ahead of the playhead going back, at the size it is shown; `frame(t)` hands over the frame at `t` seconds
// into the file, or null while its chunk is still being decoded (the caller keeps what it last drew).
import type { WrappedCanvas } from 'mediabunny';

export type Backwards = {
  /** The frame at `t` seconds into the file (the last one starting at or before it), or null while it's coming. */
  frame(t: number): HTMLCanvasElement | null;
  /** Keep the frames around `t` decoded too (the cut's end, where a loop goes back to). */
  warm(t: number): void;
  close(): void;
};

const CHUNK = 0.5; // seconds of the file decoded at a time
const AHEAD = 2; // chunks decoded ahead of the one on show (earlier in the file)

// Opens `url` (a blob URL) for playing backwards, decoded `width` px wide at most (never wider than the file).
// Null when the browser can't decode it: the caller steps the element back as before.
export async function backwards(url: string, width: number): Promise<Backwards | null> {
  const { Input, BlobSource, ALL_FORMATS, CanvasSink } = await import('mediabunny');
  let input: InstanceType<typeof Input> | null = null;
  try {
    input = new Input({ source: new BlobSource(await (await fetch(url)).blob()), formats: ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new Error('video');
    const sink = new CanvasSink(track, { width: Math.max(2, Math.min(track.displayWidth, Math.round(width / 2) * 2)), poolSize: 0 });
    return chunked(async (k, keep) => {
      const out: WrappedCanvas[] = [];
      for await (const c of sink.canvases(k * CHUNK, (k + 1) * CHUNK)) {
        if (!keep()) break;
        out.push(c);
      }
      return out.map((c) => ({ at: c.timestamp, canvas: c.canvas as HTMLCanvasElement }));
    }, () => input?.dispose());
  } catch {
    input?.dispose();
    return null;
  }
}

type Frame = { at: number; canvas: HTMLCanvasElement };

// The chunks: which are decoded, which is being decoded, which to keep. `decode(k)` gives chunk k's frames, in order
// (it stops early once `keep` says no). Apart from Mediabunny so a test can drive it.
export function chunked(decode: (k: number, keep: () => boolean) => Promise<Frame[]>, dispose: () => void): Backwards {
  const chunks = new Map<number, Frame[]>();
  let busy = -1, now = 0, warmed = -1, closed = false;
  // Played backwards, the chunks next are the earlier ones (`now - 1`, `now - 2`); the one just after stays for a
  // jitter of the clock, and the warm one for a loop.
  const wanted = (k: number) => !closed && k >= 0 && ((k >= now - AHEAD && k <= now + 1) || k === warmed);
  async function pump() {
    if (busy >= 0 || closed) return;
    // The order: the chunk on show, then the ones before it in the file (played next), then the warm one.
    const k = [...Array.from({ length: AHEAD + 1 }, (_, i) => now - i), warmed].find((x) => wanted(x) && !chunks.has(x));
    if (k === undefined) return;
    busy = k;
    try {
      const frames = await decode(k, () => wanted(k));
      if (wanted(k)) chunks.set(k, frames);
    } catch {
      chunks.set(k, []); // undecodable: not asked again
    }
    busy = -1;
    void pump();
  }
  return {
    frame(t) {
      const k = Math.max(0, Math.floor(t / CHUNK));
      if (k !== now) {
        now = k;
        for (const x of chunks.keys()) if (!wanted(x)) chunks.delete(x);
      }
      void pump();
      const own = chunks.get(k);
      if (!own) return null;
      const hit = own.findLast((f) => f.at <= t + 0.001);
      if (hit) return hit.canvas;
      // Before the chunk's first frame starts: the last frame of the chunk before.
      const before = chunks.get(k - 1);
      return before?.at(-1)?.canvas ?? own[0]?.canvas ?? null;
    },
    warm(t) {
      warmed = Math.max(0, Math.floor(t / CHUNK));
      void pump();
    },
    close() {
      closed = true;
      chunks.clear();
      dispose();
    },
  };
}

// Draws a decoded frame on the canvas shown over the paused element (sized to the frame), and says so with a `frame`
// event (the timeline's stage copies it then: lib/shotstage.ts).
export function paint(out: HTMLCanvasElement, frame: HTMLCanvasElement): void {
  if (out.width !== frame.width || out.height !== frame.height) [out.width, out.height] = [frame.width, frame.height];
  out.getContext('2d', { alpha: false })?.drawImage(frame, 0, 0);
  out.dispatchEvent(new Event('frame'));
}

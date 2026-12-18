// AS-21 Find a loop (Kiva's picks 2026-12-18, mock-up https://claude.ai/artifact/P8vgf3eKoiop4ciR5rKFrz): in and out
// points in a video where the frame that would come after the out point matches the in point's, so the cut can repeat
// without a jump. The file is read small (`SIZE`), never changed; pixelmatch (ISC) counts the pixels that differ.
// Loaded only when Find a loop is pressed: nothing here is in the start-up download.

import pixelmatch from 'pixelmatch';
import { stillsAt } from './frames';

export type Frame = Uint8ClampedArray; // RGBA, `SIZE.width` × `SIZE.height`
export type Loop = { from: number; to: number; differ: number }; // seconds in the file; `differ`: share of pixels at the join
export const SIZE = { width: 48, height: 27 };
const SHORTEST = 1; // seconds: a loop shorter than this is hardly a loop
const MOST = 300; // frames read on the first pass, so a long video takes as long as a 30 s one
const FINE = 1 / 30; // the second pass, frame by frame around each find
const NEAR = 0.5; // seconds either side of a find the second pass looks: fixed, so an hour-long video's isn't 12 s wide

// The share of pixels that differ between two frames (0 to 1).
export function differ(a: Frame, b: Frame, size = SIZE): number {
  return pixelmatch(a, b, null, size.width, size.height, { threshold: 0.1 }) / (size.width * size.height);
}

// How badly the cut from `i` to `j` jumps: frame j (what would play after the cut's last frame) against frame i (what
// plays instead), and the frames each side, so the motion carries on the same way too.
function seam(frames: Frame[], i: number, j: number, size: typeof SIZE): number {
  const main = differ(frames[j], frames[i], size);
  // A neighbour past either end of the video counts as the join itself, never as a perfect match (fresh-eyes review).
  const near = (a: number, b: number) => (a >= 0 && b >= 0 && a < frames.length && b < frames.length ? differ(frames[a], frames[b], size) : main);
  return main + 0.5 * (near(j - 1, i - 1) + near(j + 1, i + 1)) + 0.1 * drift(frames[j], frames[i]);
}
// How far the colours have moved on average (0 to 1), under what pixelmatch counts: of two joins that both look clean,
// the one where the light has drifted least wins.
function drift(a: Frame, b: Frame): number {
  let sum = 0;
  for (let k = 0; k < a.length; k += 4) sum += Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]);
  return sum / ((a.length / 4) * 765);
}

// The best loops among frames read at `times` (seconds, rising): at most `count`, best first, each at least `SHORTEST`
// long, and none starting within a second of a better one at much the same length. `pause` lets the page breathe.
export async function bestLoops(frames: Frame[], times: number[], count = 3, size = SIZE, pause: () => Promise<void> = async () => {}): Promise<Loop[]> {
  const found: { s: number; i: number; j: number }[] = [];
  let done = 0;
  for (let i = 0; i < frames.length; i++) {
    for (let j = i + 1; j < frames.length; j++) {
      if (times[j] - times[i] < SHORTEST) continue;
      found.push({ s: seam(frames, i, j, size), i, j });
      if (++done % 4000 === 0) await pause();
    }
  }
  found.sort((a, b) => a.s - b.s);
  const kept: typeof found = [];
  for (const f of found) {
    const length = times[f.j] - times[f.i];
    if (kept.every((k) => Math.abs(times[k.i] - times[f.i]) >= 1 || Math.abs(times[k.j] - times[k.i] - length) >= 0.5)) kept.push(f);
    if (kept.length === count) break;
  }
  return kept.map((k) => ({ from: times[k.i], to: times[k.j], differ: differ(frames[k.j], frames[k.i], size) }));
}

// The frame times of a first pass over `seconds` of video: evenly, at most `MOST`, at most 15 a second.
export function firstPass(seconds: number): number[] {
  const step = Math.max(1 / 15, seconds / MOST);
  const out: number[] = [];
  for (let t = 0; t < seconds - 0.01; t += step) out.push(Math.round(t * 1000) / 1000);
  return out;
}

// A loop found on the first pass made exact: the best in and out frame by frame within one first-pass step of each.
export function refine(loop: Loop, step: number, frameAt: (t: number) => Frame | undefined, size = SIZE): Loop {
  const around = (t: number) => { const out: number[] = []; for (let d = -step; d <= step + 1e-6; d += FINE) out.push(Math.max(0, t + d)); return out; };
  let best = loop;
  for (const a of around(loop.from)) {
    for (const b of around(loop.to)) {
      const fa = frameAt(a), fb = frameAt(b);
      if (!fa || !fb || b - a < SHORTEST) continue;
      const d = differ(fb, fa, size);
      if (d < best.differ - 1e-9) best = { from: a, to: b, differ: d };
    }
  }
  return { ...best, from: Math.round(best.from * 100) / 100, to: Math.round(best.to * 100) / 100 };
}

// Reads the video small (lib/frames.ts `stillsAt`, in its worker) and finds its best loops, `seconds` long. `onStep`:
// how far along (0 to 1). Null where the browser can't decode the file this way.
export async function findLoops(file: Blob, seconds: number, onStep: (done: number) => void = () => {}): Promise<Loop[] | null> {
  const canvas = new OffscreenCanvas(SIZE.width, SIZE.height), g = canvas.getContext('2d', { willReadFrequently: true })!;
  // The frames at `times`, keyed by time, asked for 50 at a time so the progress moves (`share` of it, from `base`).
  const read = async (times: number[], share: number, base: number) => {
    const out = new Map<number, Frame>();
    for (let k = 0; k < times.length; k += 50) {
      const part = times.slice(k, k + 50), stills = await stillsAt(file, part, SIZE.width * 2);
      if (!stills) return null;
      stills.forEach((still, i) => {
        if (!still) return;
        g.drawImage(still, 0, 0, SIZE.width, SIZE.height);
        out.set(part[i], g.getImageData(0, 0, SIZE.width, SIZE.height).data);
        still.close();
      });
      onStep(base + (share * Math.min(times.length, k + 50)) / times.length);
    }
    return out;
  };
  const times = firstPass(seconds), first = await read(times, 0.6, 0);
  if (!first) return null;
  const kept = times.filter((t) => first.has(t));
  const breathe = () => new Promise<void>((go) => setTimeout(go));
  const loops = await bestLoops(kept.map((t) => first.get(t)!), kept, 3, SIZE, breathe);
  const step = Math.min(times[1] ?? FINE, NEAR);
  if (step <= FINE + 1e-6 || !loops.length) return onStep(1), loops;
  const key = (t: number) => Math.max(0, Math.min(seconds - 0.01, Math.round(t * 1000) / 1000));
  const fine = new Set<number>();
  for (const l of loops) for (const t of [l.from, l.to]) for (let d = -step; d <= step + 1e-6; d += FINE) fine.add(key(t + d));
  const more = await read([...fine].sort((a, b) => a - b), 0.3, 0.7);
  onStep(1);
  return more ? loops.map((l) => refine(l, step, (t) => more.get(key(t)))) : loops;
}

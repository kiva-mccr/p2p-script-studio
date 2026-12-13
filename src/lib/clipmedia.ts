import type { Point } from './clipedit';
import { stillsAt } from './frames';
import { onFrame } from './preview';

// Drawing for the video Edit window (AS-5), split out of EditClip.svelte in CU-2.

// The filmstrip: `count` stills spread over the file, drawn from a second, hidden copy of it into `canvas(i)`.
export async function drawStills(url: string, seconds: number, count: number, canvas: (i: number) => HTMLCanvasElement | undefined) {
  if (!seconds) return;
  // RL-1: decoded by Mediabunny (lib/frames.ts); the hidden <video> below only when WebCodecs can't. AR-4: in a
  // worker, twice the strip's size: drawn on the page at the file's size, a 4K clip's stills froze it as they came.
  const file = await (await fetch(url)).blob();
  const stills = await stillsAt(file, Array.from({ length: count }, (_, i) => ((i + 0.5) / count) * seconds), (canvas(0)?.width ?? 96) * 2);
  if (stills) {
    stills.forEach((still, i) => {
      const c = canvas(i);
      if (still && c) c.getContext('2d')?.drawImage(still, 0, 0, c.width, c.height);
      still?.close();
    });
    return;
  }
  const v = document.createElement('video');
  v.muted = true;
  v.preload = 'auto';
  v.src = url;
  await new Promise<void>((done) => ((v.onloadeddata = () => done()), (v.onerror = () => done()), setTimeout(done, 5000)));
  for (let i = 0; i < count && seconds; i++) {
    await new Promise<void>((done) => {
      v.onseeked = () => done();
      v.currentTime = Math.min(seconds - 0.01, ((i + 0.5) / count) * seconds);
      setTimeout(done, 2000);
    });
    const c = canvas(i);
    if (!c || !v.videoWidth) continue;
    // Drawn from a bitmap taken once the sought frame is really there: drawImage(v) right after `seeked` could draw
    // a blank on a busy page (PB-7b, as the row's still in lib/preview.ts).
    const frame = await onFrame(v, () => createImageBitmap(v)).catch(() => null);
    if (!frame) continue;
    c.getContext('2d')?.drawImage(frame, 0, 0, c.width, c.height);
    frame.close();
  }
  v.removeAttribute('src');
  v.load();
}

// The magnifier: a `side` × `side` close-up of the picture around corner `at` of the crop, four times its size on
// screen (`shownWidth` is the picture's width on screen), with the crop's edges in white and a red cross on the corner.
export function drawLoupe(g: CanvasRenderingContext2D, video: CanvasImageSource, quad: Point[], at: number,
  size: { width: number; height: number }, shownWidth: number, side: number) {
  const [x, y] = quad[at];
  const vw = size.width, vh = size.height;
  const span = side / ((shownWidth / vw) * 4); // the picture's pixels shown across the lens
  const sx = x * vw - span / 2, sy = y * vh - span / 2;
  const k = side / span;
  g.fillStyle = '#111';
  g.fillRect(0, 0, side, side);
  g.drawImage(video, sx, sy, span, span, 0, 0, side, side);
  g.strokeStyle = '#fff';
  g.lineWidth = 1.5;
  g.beginPath();
  quad.forEach(([qx, qy], j) => (j ? g.lineTo : g.moveTo).call(g, (qx * vw - sx) * k, (qy * vh - sy) * k));
  g.closePath();
  g.stroke();
  g.strokeStyle = '#e0322b';
  g.beginPath();
  g.moveTo(side / 2 - 9, side / 2);
  g.lineTo(side / 2 + 9, side / 2);
  g.moveTo(side / 2, side / 2 - 9);
  g.lineTo(side / 2, side / 2 + 9);
  g.stroke();
}

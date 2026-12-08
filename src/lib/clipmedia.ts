import type { Point } from './clipedit';

// Drawing and measuring for the video Edit window (AS-5), split out of EditClip.svelte in CU-2.

// A video element's length in seconds, or 0. A recording made in the browser (webm) says Infinity until asked for a
// time past its end (lib/cliplength.md), so it is asked for one, waiting at most 3 s.
export async function fullLength(v: HTMLVideoElement): Promise<number> {
  if (!Number.isFinite(v.duration)) {
    const found = new Promise<void>((done) => v.addEventListener('durationchange', () => done(), { once: true }));
    v.currentTime = 1e9;
    await Promise.race([found, new Promise((done) => setTimeout(done, 3000))]);
  }
  return Number.isFinite(v.duration) ? v.duration : 0;
}

// The filmstrip: `count` stills spread over the file, drawn from a second, hidden copy of it into `canvas(i)`.
export async function drawStills(url: string, seconds: number, count: number, canvas: (i: number) => HTMLCanvasElement | undefined) {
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
    if (c && v.videoWidth) c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
  }
  v.removeAttribute('src');
  v.load();
}

// The magnifier: a `side` × `side` close-up of the picture around corner `at` of the crop, four times its size on
// screen (`shownWidth` is the picture's width on screen), with the crop's edges in white and a red cross on the corner.
export function drawLoupe(g: CanvasRenderingContext2D, video: HTMLVideoElement, quad: Point[], at: number,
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

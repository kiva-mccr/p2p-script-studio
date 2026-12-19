// The preview's picture of the moment as a PNG (DR-2), to draw on in a plugin and keep as a comment's picture. What
// the preview draws is several parts in the page (the stage's canvas, the clips on top as videos, pictures and
// canvases, or a card of words), so they are drawn again here, in the page's order, each where it shows.
import { sharpens } from './sharpens';

/** `frame 2.4 s into row 3.png`: a frame's file, named by its moment (seconds into its row) so the comment it is
 * attached to can show that moment again with nothing new in the comment's own file. */
export function frameName(n: number, into: number): string {
  return `frame ${Math.max(0, Math.round(into * 10) / 10)} s into row ${n}.png`;
}

/** The seconds into its row a frame's file was taken at, or null for any other file. A second file of the name in
 * one comment ("frame 2.4 s into row 3 2.png") still reads. */
export function frameMoment(name: string): number | null {
  const m = /^frame (\d+(?:\.\d)?) s into row \d+(?: \d+)?\.png$/i.exec(name);
  return m ? Number(m[1]) : null;
}

type Rect = { left: number; top: number; right: number; bottom: number };
const meet = (a: Rect, b: Rect): Rect => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });

// What an ancestor that clips (the box of a clip on top, a cropped video's frame) leaves of `el`'s box.
function clipOf(el: Element, screen: Element): Rect {
  let clip: Rect = screen.getBoundingClientRect();
  for (let up = el.parentElement; up && up !== screen; up = up.parentElement) {
    if (getComputedStyle(up).overflow !== 'visible') clip = meet(clip, up.getBoundingClientRect());
  }
  return clip;
}

// The colour behind the picture: the nearest ground that isn't see-through (the screen's own is its preview's).
function groundOf(el: Element | null): string {
  for (; el; el = el.parentElement) {
    const ground = getComputedStyle(el).backgroundColor;
    if (!/^(transparent|rgba\(.*, 0\))$/.test(ground)) return ground;
  }
  return '#000';
}

const sizeOf = (el: Element): [number, number] =>
  el instanceof HTMLVideoElement ? [el.videoWidth, el.videoHeight] : el instanceof HTMLImageElement ? [el.naturalWidth, el.naturalHeight] : el instanceof HTMLCanvasElement ? [el.width, el.height] : [0, 0];

/** `screen` (the preview's picture, without its bar) drawn `wide` px wide. The stage's canvas is first drawn that
 * sharp (lib/sharpens.ts: a docked preview is far smaller); a WebGL canvas that keeps no picture is asked to draw
 * (its `redraw` event) and copied in the same go. */
export async function grabFrame(screen: HTMLElement, wide: number): Promise<Blob> {
  const back = await Promise.all([...screen.querySelectorAll('canvas')].map((c) => sharpens.get(c)?.(wide)));
  try {
    return await copy(screen, wide);
  } finally {
    for (const put of back) put?.();
  }
}

function copy(screen: HTMLElement, wide: number): Promise<Blob> {
  const box = screen.getBoundingClientRect();
  const k = wide / box.width;
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = Math.round(box.height * k);
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = groundOf(screen);
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.imageSmoothingQuality = 'high';
  for (const el of screen.querySelectorAll<HTMLElement>('canvas, video, img, [data-frame-words]')) {
    // Left out: what is marked so (the words over the picture, whose equations are pictures; a shot made ready ahead,
    // which nothing covers when there is no stage), and what can't be seen.
    if (el.closest('[data-frame-skip]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect(), clip = clipOf(el, screen);
    if (el.matches('[data-frame-words]')) {
      words(pen, el, r, box, k);
      continue;
    }
    const [w, h] = sizeOf(el);
    if (!w || !h || !r.width || !r.height) continue;
    el.dispatchEvent(new Event('redraw'));
    // The picture inside its element's box, as `object-fit` puts it (a video's is `contain`).
    const fit = getComputedStyle(el).objectFit; // a canvas's too: a reversed clip's is `contain`
    const by = fit === 'contain' ? Math.min(r.width / w, r.height / h) : fit === 'cover' ? Math.max(r.width / w, r.height / h) : 0;
    const dw = by ? w * by : r.width, dh = by ? h * by : r.height;
    pen.save();
    pen.beginPath();
    pen.rect((clip.left - box.left) * k, (clip.top - box.top) * k, (clip.right - clip.left) * k, (clip.bottom - clip.top) * k);
    pen.clip();
    try {
      pen.drawImage(el as CanvasImageSource, (r.left + (r.width - dw) / 2 - box.left) * k, (r.top + (r.height - dh) / 2 - box.top) * k, dw * k, dh * k);
    } catch {
      // A picture that can't be drawn (broken, or not decoded) is left out.
    }
    pen.restore();
  }
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/png'));
}

// A card of words (a row with no picture, a placeholder): its ground and its words, wrapped as wide as it is.
function words(pen: CanvasRenderingContext2D, el: HTMLElement, r: DOMRect, box: DOMRect, k: number) {
  const look = getComputedStyle(el);
  const x = (r.left - box.left) * k, y = (r.top - box.top) * k, w = r.width * k, h = r.height * k;
  pen.fillStyle = look.backgroundColor; // see-through (a placeholder's stripes are a picture): the ground shows
  pen.fillRect(x, y, w, h);
  const size = parseFloat(look.fontSize) * k;
  pen.font = `${look.fontWeight} ${size}px ${look.fontFamily}`;
  pen.fillStyle = look.color;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const room = w - 2 * parseFloat(look.paddingLeft) * k;
  const lines: string[] = [];
  for (const word of (el.textContent ?? '').trim().split(/\s+/)) {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && pen.measureText(longer).width <= room) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  const step = size * 1.35;
  lines.forEach((line, i) => pen.fillText(line, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * step, room));
}

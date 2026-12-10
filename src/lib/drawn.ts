import { getStroke } from 'perfect-freehand';

// Marks drawn on Feedback's picture (AP-78, Kiva's pick, 2026-12-10): a click puts a ring on the spot, a drag draws a
// line. Kept in the picture's own pixels, so they land in the same place on the copied picture whatever size it shows.
export type Point = [number, number];
export type Mark = { kind: 'ring'; at: Point; size: number } | { kind: 'line'; points: Point[]; size: number };

export const RING = 18; // the ring's radius, in screen pixels
export const PEN = 4; // the line's width, in screen pixels
const CLICK = 4; // moved less than this many screen pixels: a click, so a ring

// What a press, its moves and its release make. `scale` is the picture's pixels per screen pixel.
export function markFrom(points: Point[], scale: number): Mark | null {
  if (!points.length) return null;
  const [x0, y0] = points[0];
  const far = points.some(([x, y]) => Math.hypot(x - x0, y - y0) >= CLICK * scale);
  return far ? { kind: 'line', points, size: PEN * scale } : { kind: 'ring', at: points[0], size: RING * scale };
}

// A line's outline as an SVG path (perfect-freehand, MIT): a filled shape, so it draws the same in SVG and on a canvas.
export function linePath(points: Point[], size: number): string {
  const stroke = getStroke(points, { size, thinning: 0.4, smoothing: 0.5, streamline: 0.5 });
  if (stroke.length < 2) return '';
  const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(1)},${((a[1] + b[1]) / 2).toFixed(1)}`;
  let d = `M${stroke[0][0].toFixed(1)},${stroke[0][1].toFixed(1)} Q`;
  for (let i = 0; i < stroke.length; i++) d += `${stroke[i][0].toFixed(1)},${stroke[i][1].toFixed(1)} ${mid(stroke[i], stroke[(i + 1) % stroke.length])} `;
  return d + 'Z';
}

// The ring's line width, for its radius: 3 px on screen for an 18 px ring.
export const ringWidth = (size: number) => size / 6;

// The picture with its marks on it, as a PNG, in the app's blue (`--accent`, apart from the orange outline). No marks:
// the picture as it was.
export async function withMarks(picture: Blob, marks: Mark[]): Promise<Blob> {
  if (!marks.length) return picture;
  const image = await createImageBitmap(picture);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  ctx.fillStyle = ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || 'blue';
  for (const m of marks) {
    if (m.kind === 'line') ctx.fill(new Path2D(linePath(m.points, m.size)));
    else {
      ctx.lineWidth = ringWidth(m.size);
      ctx.beginPath();
      ctx.arc(m.at[0], m.at[1], m.size, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/png'));
}

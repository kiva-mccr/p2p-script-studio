import { readFileRef } from './script';

// Where each of a collage's pictures goes (Kiva, 2026-12-08): four make a 2×2 grid in reading order (top left, top
// right, bottom left, bottom right), wide or upright; other counts sit side by side in a wide frame and one above the
// other in an upright one (SB-3). Boxes are fractions of the frame: x, y, w, h from 0 to 1.
export type Box = { x: number; y: number; w: number; h: number };
export function collageBoxes(count: number, upright: boolean): Box[] {
  if (count === 4) return [0, 1, 2, 3].map((i) => ({ x: (i % 2) / 2, y: Math.floor(i / 2) / 2, w: 0.5, h: 0.5 }));
  const each = 1 / Math.max(count, 1);
  return Array.from({ length: count }, (_, i) => (upright ? { x: 0, y: i * each, w: 1, h: each } : { x: i * each, y: 0, w: each, h: 1 }));
}

// A row's Files with two pictures' lines swapped, so a collage's (and a sequence's) order follows (Kiva, 2026-12-08,
// choice A: the order is the Files order). A tile dropped on another spot in the collage takes its place, and that
// one moves to where it was; every other line stays put.
export function swapPictures(files: string[], a: string, b: string): string[] {
  const at = (path: string) => files.findIndex((line) => { const r = readFileRef(line.trim()); return r.kind === 'path' && r.target === path; });
  const i = at(a), j = at(b);
  if (i < 0 || j < 0 || i === j) return files;
  const out = [...files];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

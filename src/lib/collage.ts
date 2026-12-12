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

// A row's Files with these pictures' lines in a new order (Kiva, 2026-12-08, choice A: the order is the Files order,
// so a sequence's order and Write's tiles follow). `order` holds the same pictures; they take the lines those pictures
// had, first to last, and every other line stays put.
export function orderPictures(files: string[], order: string[]): string[] {
  const at = (path: string) => files.findIndex((line) => { const r = readFileRef(line.trim()); return r.kind === 'path' && r.target === path; });
  const from = order.map(at);
  if (from.some((i) => i < 0) || new Set(from).size !== from.length) return files;
  const slots = [...from].sort((a, b) => a - b);
  if (slots.every((slot, i) => slot === from[i])) return files;
  const out = [...files];
  slots.forEach((slot, i) => (out[slot] = files[from[i]]));
  return out;
}

// AS-12: a collage's places (lib/timeline.ts `placesOf`) changed by the panel. Two places swapped whole; and one
// picture moved to where another is in the numbered line, the places keeping their sizes (so who shares a place
// with whom goes by position: the line is the order, the links say which neighbours share).
export function swapPlaces(places: string[][], a: number, b: number): string[][] {
  if (a === b || !places[a] || !places[b]) return places;
  const out = [...places];
  [out[a], out[b]] = [out[b], out[a]];
  return out;
}
export function movePicture(places: string[][], path: string, to: string): string[][] {
  const order = places.flat(), i = order.indexOf(path), j = order.indexOf(to);
  if (i < 0 || j < 0 || i === j) return places;
  order.splice(i, 1);
  order.splice(j, 0, path);
  return places.map((p) => order.splice(0, p.length));
}
// The pictures that share the place of the one before them: what the Timeline line keeps (`same place …`).
export const sharing = (places: string[][]) => places.flatMap((p) => p.slice(1));
// The Timeline line's `same` once the panel changed the (shown) places: a left-out picture keeps its own mark as it
// was (KP-14), every shown one is marked by where it now is.
export function sameAfter(same: string[], places: string[][]): string[] {
  const shown = new Set(places.flat());
  return [...same.filter((p) => !shown.has(p)), ...sharing(places)];
}

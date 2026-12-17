import { readFileRef } from './script';
import type { Corner, FreeBox, InsetSize } from './timeline';

// Where each of a collage's pictures goes (Kiva, 2026-12-08): four make a 2×2 grid in reading order (top left, top
// right, bottom left, bottom right), wide or upright; other counts sit side by side in a wide frame and one above the
// other in an upright one (SB-3). Boxes are fractions of the frame: x, y, w, h from 0 to 1.
export type Box = { x: number; y: number; w: number; h: number };
export function collageBoxes(count: number, upright: boolean): Box[] {
  if (count === 4) return [0, 1, 2, 3].map((i) => ({ x: (i % 2) / 2, y: Math.floor(i / 2) / 2, w: 0.5, h: 0.5 }));
  const each = 1 / Math.max(count, 1);
  return Array.from({ length: count }, (_, i) => (upright ? { x: 0, y: i * each, w: 1, h: each } : { x: i * each, y: 0, w: each, h: 1 }));
}

// AS-22: an inset clip's box, in the frame's own shape (so the same fraction across and down): small, medium or
// large (a quarter, a third, near half the frame's width), `INSET_EDGE` in from its corner. The preview, the MP4 and
// Resolve / Premiere all place it by this.
const INSET_WIDTH: Record<InsetSize, number> = { small: 0.24, medium: 0.34, large: 0.44 };
const INSET_EDGE = 0.04;
// A box set by hand (`free`, AS-25) is used as it is, in whole percents of the frame.
export function insetBox(corner: Corner, size: InsetSize, free?: FreeBox): Box {
  if (free) return { x: free.x / 100, y: free.y / 100, w: free.w / 100, h: free.w / 100 };
  const w = INSET_WIDTH[size];
  const x = corner.endsWith('left') ? INSET_EDGE : 1 - INSET_EDGE - w;
  const y = corner.startsWith('top') ? INSET_EDGE : 1 - INSET_EDGE - w;
  return { x, y, w, h: w };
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
// AS-36 (issue #849, Kiva's pick "Move between others", 2026-12-17): place `from` moved whole to where place `to` is,
// the places between shifting along. A spot on screen stays its number's, so the moved place shows in its new spot.
export function movePlace(places: string[][], from: number, to: number): string[][] {
  if (from === to || !places[from] || !places[to]) return places;
  const out = [...places];
  const [g] = out.splice(from, 1);
  out.splice(to, 0, g);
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

// Step 3 of clip unification (Kiva's go 2026-12-16, "grids plus hand frame"): a collage's places come from a ready-made
// layout or are set by hand. A cell is a place in percents of the frame, in the frame's own shape like an inset's box:
// its top left corner across and down, and its width (its height the same share of the frame's height), or `h` % of
// the height for the app's own strips (exactly `collageBoxes`, so a place set by hand never moves the others). Each
// layout is for a count of places; its first is the app's own (written as no word, drawn as today), wide or upright.
export type Cell = { x: number; y: number; w: number; h?: number; name: string };
export type Layout = { name: string; cells: Cell[] };
const cell = (name: string, x: number, y: number, w: number, h?: number): Cell => ({ x, y, w, ...(h === undefined ? {} : { h }), name });
const SIDE: Layout = { name: 'Side by side', cells: [cell('Left half', 0, 0, 50, 100), cell('Right half', 50, 0, 50, 100)] };
const STACK: Layout = { name: 'Top and bottom', cells: [cell('Top half', 0, 0, 100, 50), cell('Bottom half', 0, 50, 100, 50)] };
const TWO: Layout[] = [
  { name: 'Big and small', cells: [cell('Big', 0, 0, 70), cell('Small', 70, 35, 30)] },
  { name: 'Two thirds, one third', cells: [cell('Two thirds', 0, 16.7, 66.7), cell('One third', 66.7, 33.3, 33.3)] },
  { name: 'Full and corner', cells: [cell('Full', 0, 0, 100), cell('Corner', 66, 4, 30)] },
  { name: 'Overlapping', cells: [cell('Back', 0, 0, 62), cell('Front', 38, 38, 62)] },
  { name: 'Corners', cells: [cell('Top left', 2, 2, 48), cell('Bottom right', 50, 50, 48)] },
  { name: 'Centre pair', cells: [cell('Left of centre', 10, 30, 40), cell('Right of centre', 50, 30, 40)] },
];
const T = 100 / 3;
const COLUMNS: Layout = { name: 'Three columns', cells: [cell('Left third', 0, 0, T, 100), cell('Middle third', T, 0, T, 100), cell('Right third', 2 * T, 0, T, 100)] };
const ROWS: Layout = { name: 'Three rows', cells: [cell('Top third', 0, 0, 100, T), cell('Middle third', 0, T, 100, T), cell('Bottom third', 0, 2 * T, 100, T)] };
const THREE: Layout[] = [
  { name: 'Big and two small', cells: [cell('Big', 0, 0, 66.7), cell('Top small', 66.7, 0, 33.3), cell('Lower small', 66.7, 33.3, 33.3)] },
  { name: 'One on top, two below', cells: [cell('Top', 25, 0, 50), cell('Bottom left', 0, 50, 50), cell('Bottom right', 50, 50, 50)] },
  { name: 'Diagonal', cells: [cell('Top left', 0, 0, 40), cell('Middle', 30, 30, 40), cell('Bottom right', 60, 60, 40)] },
];
// The ready-made layouts for this many places, the app's own first: none past three (not decided yet).
export function layoutsFor(count: number, upright: boolean): Layout[] {
  if (count === 2) return upright ? [STACK, SIDE, ...TWO] : [SIDE, STACK, ...TWO];
  if (count === 3) return upright ? [ROWS, COLUMNS, ...THREE] : [COLUMNS, ROWS, ...THREE];
  return [];
}
// The places as the app lays them out with no layout picked: `collageBoxes`, as cells.
const CORNER = ['Top left', 'Top right', 'Bottom left', 'Bottom right'];
function ownCells(count: number, upright: boolean): Cell[] {
  const own = layoutsFor(count, upright)[0];
  if (own) return own.cells;
  return collageBoxes(count, upright).map((b, i) => cell(count === 4 ? CORNER[i] : `Place ${i + 1}`, b.x * 100, b.y * 100, b.w * 100, b.h * 100));
}
const named = (count: number, name: string) => [...layoutsFor(count, false), ...layoutsFor(count, true)].find((l) => l.name.toLowerCase() === name.toLowerCase());
// Each place's cell: set by hand (`hand`, by place), else the layout's, else the app's own. `layout` as written (any case).
export function placeCells(count: number, layout: string | undefined, hand: (FreeBox | undefined)[], upright: boolean): Cell[] {
  const base = (layout && named(count, layout)?.cells) || ownCells(count, upright);
  return Array.from({ length: count }, (_, i) => { const h = hand[i]; return h ? cell('By hand', h.x, h.y, h.w) : base[i] ?? ownCells(count, upright)[i]; });
}
// The boxes a collage is drawn in: undefined with no layout picked and none set by hand, drawn as before
// (collageBoxes, the same boxes), so scripts written before step 3 look the same.
export function placedBoxes(count: number, layout: string | undefined, hand: (FreeBox | undefined)[], upright: boolean): Box[] | undefined {
  if (!layout && !hand.some(Boolean)) return undefined;
  return placeCells(count, layout, hand, upright).map((c) => ({ x: c.x / 100, y: c.y / 100, w: c.w / 100, h: (c.h ?? c.w) / 100 }));
}
// A place's colour (tokens.css): the same everywhere the place shows.
export const placeColour = (i: number) => (i < 3 ? `var(--place-${i + 1})` : 'var(--place-more)');
// A cell as a box in the frame's shape, as a picture of that shape shows in it (fitted, in its middle): how a place
// of the app's own strips is set by hand or saved, so it doesn't move.
export function frameCell(c: Cell): Cell {
  const h = c.h ?? c.w, w = Math.min(c.w, h);
  return { x: c.x + (c.w - w) / 2, y: c.y + (h - w) / 2, w, name: c.name };
}

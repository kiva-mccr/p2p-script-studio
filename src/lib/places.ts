import { frameCell, layoutsFor, placeCells, type Cell } from './collage';
import type { Row } from './script';
import { changeChoices, freeBox, readChoices, rowPlaces, type FreeBox } from './timeline';

// A collage's places and their boxes (clip unification steps 3 and 7), for the row panel (TimelinePanel.svelte) and the
// big preview's boxes (Timeline.svelte), so both read and write a place the same way.

// A collage row's places (each place's pictures, Files order) and each place's cell as it is now. `picks`: the
// pictures the row shows (its block's).
export function collagePlaces(row: Row, picks: string[], upright: boolean): { places: string[][]; cells: Cell[] } {
  const c = readChoices(row.timeline);
  if (!c.collage) return { places: [], cells: [] };
  const places = rowPlaces(row, c, picks);
  return { places, cells: placeCells(places.length, c.layout, places.map((p) => c.boxes?.[p[0]]), upright) };
}

// The row's Timeline line with place `i` set by hand. Its layout is written out (or, past three places, every place's
// box), so the others stay put.
export function placeByHand(row: Row, places: string[][], cells: Cell[], i: number, box: FreeBox, upright: boolean): string {
  return changeChoices(row, (c) => {
    const own = layoutsFor(places.length, upright)[0];
    if (!c.layout && own) c.layout = own.name.toLowerCase();
    const boxes = { ...c.boxes };
    if (!own) places.forEach((p, k) => { const f = frameCell(cells[k]); boxes[p[0]] ??= freeBox(f.x, f.y, f.w); });
    boxes[places[i][0]] = box;
    c.boxes = boxes;
  });
}

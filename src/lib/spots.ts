import { insetBox } from './collage';
import { CORNERS, freeBox, type FreeBox, type Inset, type InsetSize } from './timeline';

// A clip on top's spot (clip unification step 7, Kiva's picks 2026-12-16 16:01-16:13Z): nine spots, 3 × 3, 4% in from
// the frame's edges (the middle ones centred), and the sizes S M L Full (a quarter, a third, half, the whole frame).
// A spot is an anchor: a new size keeps it (Kiva found Full losing it). Between spots the place is "Custom".
// The place is written in the old words when it is one of them (a corner, small / medium / large: `top left small`),
// else as a box set by hand (`at 4% 4% size 25%`), so scripts keep their words where they can.
export const SPOTS = ['Top left', 'Top', 'Top right', 'Left', 'Centre', 'Right', 'Bottom left', 'Bottom', 'Bottom right'];
export const SIZES: [number, string][] = [[25, 'S'], [33, 'M'], [50, 'L'], [100, 'Full']];
const EDGE = 4;
const along = (k: number, w: number) => (w > 100 - 2 * EDGE ? (100 - w) / 2 : k === 0 ? EDGE : k === 1 ? (100 - w) / 2 : 100 - EDGE - w);
// The box of spot `s` (0 to 8, reading order) at width `w` %.
export function spotBox(s: number, w: number): FreeBox {
  return freeBox(along(s % 3, w), along(Math.floor(s / 3), w), w);
}
// A place as a box in percents (frame-shaped).
export function boxOf(p: Pick<Inset, 'corner' | 'size' | 'box'>): FreeBox {
  const b = insetBox(p.corner, p.size, p.box);
  return { x: b.x * 100, y: b.y * 100, w: b.w * 100 };
}
export const sameBox = (a: FreeBox, b: FreeBox) => Math.abs(a.x - b.x) < 0.6 && Math.abs(a.y - b.y) < 0.6 && Math.abs(a.w - b.w) < 0.6;
// The spot a place sits in, or -1 (Custom).
export function spotOf(p: Pick<Inset, 'corner' | 'size' | 'box'>): number {
  const b = boxOf(p);
  return SPOTS.findIndex((_, s) => sameBox(spotBox(s, b.w), b));
}
// A box as a place: the old words where they say exactly this box, else the box set by hand.
const WORDS: InsetSize[] = ['small', 'medium', 'large'];
export function placeOf(box: FreeBox): Pick<Inset, 'corner' | 'size' | 'box'> {
  for (const corner of CORNERS) for (const size of WORDS) if (sameBox(boxOf({ corner, size }), box)) return { corner, size, box: undefined };
  return { corner: 'bottom right', size: 'medium', box };
}

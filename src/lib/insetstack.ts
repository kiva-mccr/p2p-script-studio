import { insetBox } from './collage';
import { placeKey, placeOrder, type Inset, type InsetClip } from './timeline';

// AS-26 (Kiva's drawing, 2026-12-16: "a main clip and then lil clips that can lie on top depending on the inset
// place"): where each inset clip's strip lies on the Pictures track (screens/InsetStack.svelte). Closed, a strip sits
// along the top of the tile when its place's box has its middle in the top half of the frame, else along the bottom;
// different places in one band are stepped so each shows an edge. Open, each place has its own line above the track,
// the first place in `placeOrder` the bottom line.

// A place in plain words, for the label at the left of its line: "Top left · small", or "Placed by hand".
export function placeWords(i: Pick<Inset, 'corner' | 'size' | 'box'>): string {
  if (i.box) return 'Placed by hand';
  return `${i.corner[0].toUpperCase()}${i.corner.slice(1)} · ${i.size}`;
}

// Whether a place plays in the top half of the picture (its box's middle above the frame's middle).
export const playsHigh = (i: Pick<Inset, 'corner' | 'size' | 'box'>): boolean => {
  const b = insetBox(i.corner, i.size, i.box);
  return b.y + b.h / 2 < 0.5;
};

// The script's stack: its lines (bottom first, as `placeOrder`), and for each place its line, its band and its step in
// the band (0 nearest the tile's edge; steps go round after `STEPS`, so a crowded band never runs off the tile).
export type StackLine = { key: string; words: string };
export type StackPlace = { line: number; high: boolean; step: number };
const STEPS = 3;
export function stackOf(insets: InsetClip[]): { lines: StackLine[]; places: Map<string, StackPlace> } {
  const keys = placeOrder(insets);
  const first = new Map(insets.map((c) => [placeKey(c), c] as const).reverse());
  const places = new Map<string, StackPlace>();
  const inBand = { high: 0, low: 0 };
  const lines = keys.map((key, line) => {
    const c = first.get(key)!;
    const high = playsHigh(c);
    places.set(key, { line, high, step: inBand[high ? 'high' : 'low']++ % STEPS });
    return { key, words: placeWords(c) };
  });
  return { lines, places };
}

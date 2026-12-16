import { insetBox } from './collage';
import { freeBox, placeKey, placeOrder, type Inset, type InsetClip } from './timeline';
import { placeFrom } from './layers';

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
// AS-29: the place the preview outlines: its key and place, and the clip pointed at or picked (null: a picked line).
export type Outline = { key: string; place: Pick<Inset, 'corner' | 'size' | 'box'>; clip: string | null };
export type StackLine = { key: string; words: string; place: Pick<Inset, 'corner' | 'size' | 'box'> };
export type StackPlace = { line: number; high: boolean; step: number };
const STEPS = 3;
export function stackOf(insets: InsetClip[], layers: string[] = []): { lines: StackLine[]; places: Map<string, StackPlace> } {
  // AS-29b: as `placeOrder`, but a place listed in the script's layers with no clips is an empty line, where it is listed.
  const keys = [...[...layers].reverse(), ...placeOrder(insets).filter((k) => !layers.includes(k))];
  const first = new Map<string, Pick<Inset, 'corner' | 'size' | 'box'>>(insets.map((c) => [placeKey(c), c] as const).reverse());
  for (const k of layers) if (!first.has(k)) first.set(k, placeFrom(k)!);
  const places = new Map<string, StackPlace>();
  const inBand = { high: 0, low: 0 };
  const lines = keys.map((key, line) => {
    const c = first.get(key)!;
    const high = playsHigh(c);
    places.set(key, { line, high, step: inBand[high ? 'high' : 'low']++ % STEPS });
    return { key, words: placeWords(c), place: { corner: c.corner, size: c.size, ...(c.box ? { box: c.box } : {}) } };
  });
  return { lines, places };
}

// AS-29 (Kiva's picks 2026-12-16): no two clips overlap in one line. Where a clip `seconds` long would start at
// `start` in a line holding `others`, the nearest start from which it fits in a free gap, starting no later than
// `latest` (the tracks keep a clip starting before the script's end: it may run past it), or null when no gap is long
// enough (then nothing changes).
type Span = { start: number; seconds: number };
const NUDGE = 1e-6;
export function fitIn(others: Span[], start: number, seconds: number, latest = Infinity): number | null {
  const sorted = [...others].sort((a, b) => a.start - b.start);
  const gaps: [number, number][] = [];
  let from = 0;
  for (const o of sorted) {
    gaps.push([from, o.start]);
    from = Math.max(from, o.start + o.seconds);
  }
  gaps.push([from, latest + seconds]);
  let best: number | null = null;
  for (const [a, b] of gaps) {
    if (b - a < seconds - NUDGE) continue;
    const at = Math.max(a, Math.min(start, b - seconds));
    if (best === null || Math.abs(at - start) < Math.abs(best - start)) best = at;
  }
  return best;
}

// How far a clip's ends may be trimmed in its line (AS-29): its start no earlier than the end of the clip before it
// (or 0), its end no later than the start of the clip after it (or `end`).
export function trimRoom(others: Span[], clip: Span, end: number): { min: number; max: number } {
  const stop = clip.start + clip.seconds;
  let min = 0, max = end;
  for (const o of others) {
    if (o.start + o.seconds <= clip.start + NUDGE) min = Math.max(min, o.start + o.seconds);
    else if (o.start >= stop - NUDGE) max = Math.min(max, o.start);
  }
  return { min, max: Math.max(max, stop) };
}

// The clips on show at `t` (the "Now at the playhead" badge, AS-29): one per place, the later where two in one place
// overlap (as lib/onscreen.ts `insetsAt`), front first (the last place in `placeOrder` is drawn on top).
export function showingAt(insets: InsetClip[], t: number, layers: string[] = []): InsetClip[] {
  const on = new Map<string, InsetClip>();
  for (const c of insets) if (c.start <= t + NUDGE && t < c.start + c.seconds - NUDGE) on.set(placeKey(c), c);
  return placeOrder(insets, layers).flatMap((key) => on.get(key) ?? []).reverse();
}

// AS-29b, lines as layers (bottom first, as `stackOf`'s lines): the order with the line at `from` carried `by` lines
// up (down when less than 0), the others sliding to make room.
export function carried(keys: string[], from: number, by: number): string[] {
  const to = Math.min(keys.length - 1, Math.max(0, from + by));
  const rest = keys.filter((_, i) => i !== from);
  rest.splice(to, 0, keys[from]);
  return rest;
}
// A new line placed by hand: a box 30% wide where no line's is yet (null when all the spots are taken).
const SPOTS = [[35, 35], [5, 5], [65, 5], [5, 60], [65, 60], [35, 5], [35, 60]];
export function freeSpot(keys: string[]): string | null {
  return SPOTS.map(([x, y]) => placeKey({ corner: 'bottom right', size: 'medium', box: freeBox(x, y, 30) })).find((k) => !keys.includes(k)) ?? null;
}

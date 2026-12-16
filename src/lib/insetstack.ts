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
export type StackLine = { key: string; words: string; place: Pick<Inset, 'corner' | 'size' | 'box'> };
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
export function showingAt(insets: InsetClip[], t: number): InsetClip[] {
  const on = new Map<string, InsetClip>();
  for (const c of insets) if (c.start <= t + NUDGE && t < c.start + c.seconds - NUDGE) on.set(placeKey(c), c);
  return placeOrder(insets).flatMap((key) => on.get(key) ?? []).reverse();
}

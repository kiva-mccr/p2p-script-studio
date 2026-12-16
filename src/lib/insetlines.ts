import { placeKey, placeOrder, type Inset, type InsetClip } from './timeline';

// AS-26 (Kiva, 2026-12-16, direction B "a line for each place, always open"): the inset track as one line for each
// place in use, so clips that show together never cover each other on the timeline. Clips in one place take turns, so
// a line reads as that place's sequence.
export type Place = Pick<Inset, 'corner' | 'size' | 'box'>;
export type InsetLine = { key: string; place: Place; words: string; clips: InsetClip[] };

// A place in words, for its line's label: "Top left · small", or "Placed by hand" for a box set by hand.
export const placeWords = (p: Place): string => (p.box ? 'Placed by hand' : `${p.corner[0].toUpperCase()}${p.corner.slice(1)} · ${p.size}`);

// The lines, top first, in `placeOrder` (the order each place is first used), each with its clips in start order.
// `place` is the line's place as a change to a clip (`box` always named, so a corner's line clears a box set by hand).
export function insetLines(insets: InsetClip[]): InsetLine[] {
  return placeOrder(insets).map((key) => {
    const clips = insets.filter((c) => placeKey(c) === key), { corner, size, box } = clips[0];
    const place = { corner, size, box };
    return { key, place, words: placeWords(place), clips };
  });
}

// Which line a pointer at `y` is over, from the lines' tops and bottoms read when the drag started; null off them all.
export function lineUnder(lines: { key: string; top: number; bottom: number }[], y: number): string | null {
  return lines.find((l) => y >= l.top && y <= l.bottom)?.key ?? null;
}

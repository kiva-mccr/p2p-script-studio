// AS-26 (Kiva, 2026-12-16, direction B): the inset track as one line for each place in use.
import { describe, expect, it } from 'vitest';
import { insetLines, lineUnder, placeWords } from '../../src/lib/insetlines';
import type { InsetClip } from '../../src/lib/timeline';

const clip = (path: string, start: number, place: Partial<InsetClip> = {}): InsetClip =>
  ({ path, from: 0, for: 2, corner: 'bottom right', size: 'medium', id: 'r', n: 0, start, seconds: 2, video: false, ...place });

describe('a line for each inset place (AS-26)', () => {
  it('words a place: its corner and size, or placed by hand', () => {
    expect(placeWords({ corner: 'top left', size: 'small' })).toBe('Top left · small');
    expect(placeWords({ corner: 'bottom right', size: 'large' })).toBe('Bottom right · large');
    expect(placeWords({ corner: 'top left', size: 'small', box: { x: 40, y: 50, w: 30 } })).toBe('Placed by hand');
  });
  it('groups clips by place, first used on top, each line in start order', () => {
    const a = clip('a.png', 1, { corner: 'top left', size: 'small' });
    const b = clip('b.png', 2);
    const c = clip('c.png', 4, { corner: 'top left', size: 'small' });
    const d = clip('d.png', 5, { box: { x: 40, y: 50, w: 30 } });
    const lines = insetLines([a, b, c, d]);
    expect(lines.map((l) => l.key)).toEqual(['top left small', 'bottom right medium', 'at 40% 50% size 30%']);
    expect(lines[0].clips.map((x) => x.path)).toEqual(['a.png', 'c.png']);
    expect(lines.map((l) => l.words)).toEqual(['Top left · small', 'Bottom right · medium', 'Placed by hand']);
    // A line's place names its box, even when none, so a corner's line clears a box set by hand.
    expect(lines[0].place).toEqual({ corner: 'top left', size: 'small', box: undefined });
    expect('box' in lines[0].place).toBe(true);
    expect(lines[2].place.box).toEqual({ x: 40, y: 50, w: 30 });
    expect(insetLines([])).toEqual([]);
  });
  it('finds the line under the pointer, or none', () => {
    const spans = [{ key: 'one', top: 100, bottom: 134 }, { key: 'two', top: 138, bottom: 172 }];
    expect(lineUnder(spans, 120)).toBe('one');
    expect(lineUnder(spans, 172)).toBe('two');
    expect(lineUnder(spans, 136)).toBeNull();
    expect(lineUnder(spans, 300)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { placeWords, playsHigh, stackOf } from '../../src/lib/insetstack';
import type { InsetClip } from '../../src/lib/timeline';

// AS-26: where the inset clips' strips lie on the Pictures track, and their lines in the open stack.
const clip = (path: string, place: Partial<InsetClip>): InsetClip =>
  ({ path, from: 0, for: null, corner: 'bottom right', size: 'medium', id: 'r', n: 0, start: 0, seconds: 1, video: false, past: 0, cut: 0, ...place });

describe('the stack of clips on top (AS-26)', () => {
  it('names a place in plain words', () => {
    expect(placeWords({ corner: 'top left', size: 'small' })).toBe('Top left · small');
    expect(placeWords({ corner: 'bottom right', size: 'large' })).toBe('Bottom right · large');
    expect(placeWords({ corner: 'top left', size: 'small', box: { x: 10, y: 10, w: 30 } })).toBe('Placed by hand');
  });
  it('puts a place in the top or bottom half by its box\'s middle', () => {
    expect(playsHigh({ corner: 'top right', size: 'large' })).toBe(true);
    expect(playsHigh({ corner: 'bottom left', size: 'small' })).toBe(false);
    expect(playsHigh({ corner: 'top left', size: 'small', box: { x: 0, y: 10, w: 30 } })).toBe(true);
    expect(playsHigh({ corner: 'top left', size: 'small', box: { x: 0, y: 40, w: 30 } })).toBe(false); // middle at 55%
    expect(playsHigh({ corner: 'top left', size: 'small', box: { x: 0, y: 35, w: 30 } })).toBe(false); // on the middle: low
  });
  it('gives each place one line, bottom first, and steps places in one band', () => {
    const { lines, places } = stackOf([
      clip('a', { corner: 'top left', size: 'small' }),
      clip('b', { corner: 'top right', size: 'medium' }),
      clip('c', { corner: 'bottom left', size: 'small' }),
      clip('d', { corner: 'bottom left', size: 'small' }),
      clip('e', { box: { x: 40, y: 50, w: 30 } }),
    ]);
    expect(lines.map((l) => l.words)).toEqual(['Top left · small', 'Top right · medium', 'Bottom left · small', 'Placed by hand']);
    expect(places.get('top left small')).toEqual({ line: 0, high: true, step: 0 });
    expect(places.get('top right medium')).toEqual({ line: 1, high: true, step: 1 });
    expect(places.get('bottom left small')).toEqual({ line: 2, high: false, step: 0 });
    expect(places.get('at 40% 50% size 30%')).toEqual({ line: 3, high: false, step: 1 });
  });
  it('goes round after three steps, so a crowded band stays on the tile', () => {
    const corners = ['top left', 'top right'] as const, sizes = ['small', 'medium', 'large'] as const;
    const all = corners.flatMap((corner) => sizes.map((size) => clip(`${corner}${size}`, { corner, size })));
    expect([...stackOf(all).places.values()].map((p) => p.step)).toEqual([0, 1, 2, 0, 1, 2]);
    expect(stackOf([]).lines).toEqual([]);
  });
});

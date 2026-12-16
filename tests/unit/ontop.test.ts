// AS-26 (Kiva, 2026-12-16, direction C): the clips on top of a row's picture, as its panel and its tile show them.
import { describe, expect, it } from 'vitest';
import { onTopOf, stripSpan, trailSteps } from '../../src/lib/ontop';
import type { InsetClip } from '../../src/lib/timeline';

const clip = (id: string, n: number, start: number, seconds: number, more: Partial<InsetClip> = {}): InsetClip =>
  ({ path: `assets/${id}${n}.png`, from: 0, for: null, corner: 'bottom right', size: 'medium', id, n, start, seconds, video: false, ...more });

describe('the clips on top of a row (AS-26)', () => {
  it('lists a row’s clips by place, numbered in the order each place is first used, clips in one place in turn', () => {
    const insets = [
      clip('a', 0, 1, 3, { corner: 'top left' }), clip('b', 0, 2, 3), clip('a', 1, 2, 2),
      clip('a', 2, 4, 2, { corner: 'top left' }), clip('a', 3, 5, 1, { box: { x: 10, y: 10, w: 30 } }),
    ];
    const places = onTopOf(insets, 'a');
    expect(places.map((p) => [p.n, p.key, p.clips.map((c) => c.n)])).toEqual([
      [1, 'top left medium', [0, 2]], [2, 'bottom right medium', [1]], [3, 'at 10% 10% size 30%', [3]],
    ]);
    expect(onTopOf(insets, 'c')).toEqual([]);
  });

  it('spans the row, or to the latest end, and a fifth more', () => {
    expect(stripSpan(10, 5, [clip('a', 0, 11, 2)])).toBeCloseTo(6);
    expect(stripSpan(10, 5, [clip('a', 0, 12, 8)])).toBeCloseTo(12);
    expect(stripSpan(10, 0, [])).toBeCloseTo(0.6);
  });

  it('steps the lines of clips that overlap in time, and reuses a step once it is free', () => {
    expect(trailSteps([clip('a', 0, 0, 4), clip('a', 1, 1, 2), clip('a', 2, 3, 2), clip('b', 0, 4, 1), clip('b', 1, 5, 1)])).toEqual([0, 1, 1, 0, 0]);
    expect(trailSteps([])).toEqual([]);
  });
});

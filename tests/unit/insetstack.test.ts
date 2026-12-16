import { describe, expect, it } from 'vitest';
import { fitIn, placeWords, playsHigh, showingAt, stackOf, trimRoom } from '../../src/lib/insetstack';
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
  it('orders its lines by the script\'s layers, a listed place with no clips an empty line where it is listed (AS-29b)', () => {
    const a = clip('a', { corner: 'top left', size: 'small' }), b = clip('b', { corner: 'bottom left', size: 'small' });
    const { lines } = stackOf([a, b], ['top left small', 'at 35% 35% size 30%', 'bottom left small']);
    expect(lines.map((l) => l.words)).toEqual(['Bottom left · small', 'Placed by hand', 'Top left · small']); // bottom first
    expect(lines[1].place).toEqual({ corner: 'bottom right', size: 'medium', box: { x: 35, y: 35, w: 30 } });
    expect(stackOf([a, b], ['at 35% 35% size 30%']).lines.map((l) => l.key)).toEqual(['at 35% 35% size 30%', 'top left small', 'bottom left small']);
    expect(showingAt([a, b], 0.5, ['top left small', 'bottom left small']).map((c) => c.path)).toEqual(['a', 'b']);
  });
});

describe('editing the stack (AS-29)', () => {
  const at = (start: number, seconds: number) => ({ start, seconds });
  it('slides a clip to the nearest free gap of its line, or nowhere when no gap is long enough', () => {
    const line = [at(2, 2), at(6, 1)]; // taken: 2-4 and 6-7
    expect(fitIn(line, 0.5, 1)).toBe(0.5); // fits before the first
    expect(fitIn(line, 1.5, 1)).toBe(1); // slid back to end at 2
    expect(fitIn(line, 3.5, 1.5)).toBe(4); // slid on into 4-6
    expect(fitIn(line, 5.5, 3)).toBe(7); // only after the last
    expect(fitIn([at(0, 2), at(2, 5)], 1, 3)).toBe(7);
    expect(fitIn([], 3, 2)).toBe(3);
    expect(fitIn(line, -1, 1)).toBe(0);
    expect(fitIn(line, 9, 2, 8)).toBe(8); // starts no later than `latest`; it may run past it
    expect(fitIn([at(0, 2), at(3, 6)], 5, 2, 8)).toBeNull(); // the line is full up to the latest start
  });
  it('stops a trimmed end at the next clip in its line', () => {
    const line = [at(1, 1), at(6, 2)];
    expect(trimRoom(line, at(3, 2), 20)).toEqual({ min: 2, max: 6 });
    expect(trimRoom([], at(3, 2), 20)).toEqual({ min: 0, max: 20 });
    expect(trimRoom([at(4, 1)], at(1, 3), 20)).toEqual({ min: 0, max: 4 }); // touching ends count as next
  });
  it('lists the clips on show at a moment, one per place, front first', () => {
    const a = clip('a', { corner: 'top left', size: 'small', start: 0, seconds: 5 });
    const b = clip('b', { corner: 'bottom left', size: 'small', start: 1, seconds: 5 });
    const c = clip('c', { corner: 'top left', size: 'small', start: 2, seconds: 1 });
    expect(showingAt([a, b, c], 2.5).map((x) => x.path)).toEqual(['b', 'c']); // c over a in its place; b's place on top
    expect(showingAt([a, b, c], 0.5).map((x) => x.path)).toEqual(['a']);
    expect(showingAt([a, b, c], 9)).toEqual([]);
  });
});

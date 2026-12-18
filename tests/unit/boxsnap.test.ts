import { describe, expect, it } from 'vitest';
import { roundAround, snapMove, snapSize } from '../../src/lib/boxsnap';
import { freeBox } from '../../src/lib/timeline';
import { placeOf, spotBox, spotOf } from '../../src/lib/spots';

describe('box snapping on the preview (step 7)', () => {
  it('snaps a moved box’s edges and middle to the frame’s lines and other boxes, with a guide; Alt moves exactly', () => {
    const m = snapMove({ x: 5, y: 33, w: 30 }, []);
    expect(m.box).toEqual({ x: 4, y: 100 / 3, w: 30 }); // left edge to the 4% margin, top to a third
    expect(m.guides).toEqual([{ axis: 'x', at: 4 }, { axis: 'y', at: 100 / 3 }]);
    // Its middle to the frame's middle, and its right edge to another box's left.
    expect(snapMove({ x: 34.5, y: 20, w: 30 }, []).box.x).toBe(35);
    expect(snapMove({ x: 9, y: 20, w: 30 }, [{ x: 40, y: 70, w: 10 }]).box.x).toBe(10);
    expect(snapMove({ x: 5, y: 33, w: 30 }, [], true)).toEqual({ box: { x: 5, y: 33, w: 30 }, guides: [] });
    expect(snapMove({ x: 20, y: 20, w: 20 }, []).guides).toEqual([]);
  });

  it('snaps a size to ¼ ⅓ ½ ⅔ ¾ and full, or the moving edge to a line, keeping the point held still', () => {
    // Sized from its top left corner (bottom right held at 60, 60): 24 snaps to 25.
    expect(snapSize(24, { x: 60, y: 60 }, -1, -1, [])).toEqual({ box: { x: 35, y: 35, w: 25 }, guides: [{ axis: 'x', at: 35 }, { axis: 'y', at: 35 }] });
    // Around its middle (50, 50): 49 to a half.
    expect(snapSize(49, { x: 50, y: 50 }, 0, 0, []).box).toEqual({ x: 25, y: 25, w: 50 });
    // Its right edge onto the 96% margin.
    const s = snapSize(45.5, { x: 50, y: 10 }, 1, 1, []);
    expect(s.box.w).toBe(46);
    expect(s.guides).toEqual([{ axis: 'x', at: 96 }]);
    expect(snapSize(24, { x: 60, y: 60 }, -1, -1, [], true).box.w).toBe(24);
  });
});

describe('a clip on top’s spot (step 7)', () => {
  it('has nine spots 4% in, middles centred; a size keeps the spot; Full fills the frame', () => {
    expect(spotBox(0, 25)).toEqual({ x: 4, y: 4, w: 25 });
    expect(spotBox(4, 50)).toEqual({ x: 25, y: 25, w: 50 });
    expect(spotBox(8, 33)).toEqual({ x: 63, y: 63, w: 33 });
    expect(spotBox(2, 100)).toEqual({ x: 0, y: 0, w: 100 });
  });

  it('reads the old words as a spot, a box between spots as Custom, and writes the old words where they fit', () => {
    expect(spotOf({ corner: 'top left', size: 'small' })).toBe(0);
    expect(spotOf({ corner: 'bottom right', size: 'large' })).toBe(8);
    expect(spotOf({ corner: 'bottom right', size: 'medium', box: { x: 38, y: 4, w: 25 } })).toBe(1);
    expect(spotOf({ corner: 'bottom right', size: 'medium', box: { x: 10, y: 10, w: 25 } })).toBe(-1);
    expect(placeOf({ x: 72, y: 72, w: 24 })).toEqual({ corner: 'bottom right', size: 'small', box: undefined });
    expect(placeOf({ x: 4, y: 4, w: 34 })).toEqual({ corner: 'top left', size: 'medium', box: undefined });
    expect(placeOf({ x: 10, y: 4, w: 34 }).box).toEqual({ x: 10, y: 4, w: 34 });
  });
});

describe('roundAround (a box sized from its middle, rounded on letting go; Kiva 2026-12-18)', () => {
  it('keeps the middle still: a size that would put the corner on a half percent goes to the next whole one', () => {
    expect(roundAround({ x: 39.4, y: 29.4, w: 21.2 })).toEqual({ x: 39, y: 29, w: 22 }); // middle 50, 40
    expect(roundAround({ x: 39.75, y: 29.75, w: 20.5 })).toEqual({ x: 40, y: 30, w: 20 });
  });
  it('a middle on a half percent keeps an odd size', () => {
    expect(roundAround({ x: 40.1, y: 10.1, w: 20.8 })).toEqual({ x: 40, y: 10, w: 21 }); // middle 50.5, 20.5
  });
});

describe('freeBox exact (a box mid-drag)', () => {
  it('keeps fractions, still inside the frame', () => {
    expect(freeBox(10.25, 3.5, 20.75, true)).toEqual({ x: 10.25, y: 3.5, w: 20.75 });
    expect(freeBox(-2, 90.5, 20.5, true)).toEqual({ x: 0, y: 79.5, w: 20.5 });
    expect(freeBox(10.25, 3.5, 20.75)).toEqual({ x: 10, y: 4, w: 21 });
  });
});

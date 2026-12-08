import { describe, expect, it } from 'vitest';
import { collageBoxes, swapPictures } from '../../src/lib/collage';

describe('collage layout and order', () => {
  it('puts four pictures in a 2×2 grid in reading order, wide or upright', () => {
    const grid = [{ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }];
    expect(collageBoxes(4, false)).toEqual(grid);
    expect(collageBoxes(4, true)).toEqual(grid);
  });

  it('keeps two and three side by side, stacked when upright', () => {
    expect(collageBoxes(2, false)).toEqual([{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }]);
    expect(collageBoxes(3, true).map((b) => b.y)).toEqual([0, 1 / 3, 2 / 3]);
  });

  it('swaps two pictures’ lines in Files, keeping credits and every other line in place', () => {
    const files = ['assets/a.png [@cred]', '[Link](https://example.com)', 'assets/b.mp4 (timeline)', 'A note', 'assets/c.png'];
    expect(swapPictures(files, 'assets/c.png', 'assets/a.png')).toEqual(['assets/c.png', '[Link](https://example.com)', 'assets/b.mp4 (timeline)', 'A note', 'assets/a.png [@cred]']);
    expect(swapPictures(files, 'assets/a.png', 'assets/missing.png')).toBe(files);
  });
});

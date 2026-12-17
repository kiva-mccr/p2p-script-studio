import { describe, expect, it } from 'vitest';
import { collageBoxes, movePicture, movePlace, orderPictures, sameAfter, sharing, swapPlaces } from '../../src/lib/collage';
import { placesOf } from '../../src/lib/timeline';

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

  it('puts pictures’ lines in a new order in Files, keeping credits and every other line in place', () => {
    const files = ['assets/a.png [@cred]', '[Link](https://example.com)', 'assets/b.mp4 (timeline)', 'A note', 'assets/c.png'];
    expect(orderPictures(files, ['assets/c.png', 'assets/b.mp4', 'assets/a.png'])).toEqual(['assets/c.png', '[Link](https://example.com)', 'assets/b.mp4 (timeline)', 'A note', 'assets/a.png [@cred]']);
    // Only the pictures named move, among the lines they had: one left out of the collage stays where it is.
    expect(orderPictures(files, ['assets/c.png', 'assets/a.png'])).toEqual(['assets/c.png', '[Link](https://example.com)', 'assets/b.mp4 (timeline)', 'A note', 'assets/a.png [@cred]']);
    expect(orderPictures(files, ['assets/a.png', 'assets/missing.png'])).toBe(files);
    expect(orderPictures(files, ['assets/a.png', 'assets/b.mp4', 'assets/c.png'])).toBe(files);
  });

  it('AS-12: swaps two places whole, and moves a picture along the line with the places keeping their sizes', () => {
    const places = [['leaf'], ['a', 'b', 'c'], ['d']];
    expect(swapPlaces(places, 0, 1)).toEqual([['a', 'b', 'c'], ['leaf'], ['d']]);
    expect(swapPlaces(places, 0, 5)).toEqual(places);
    // AS-36: a whole place moved to where another is, the ones between shifting along.
    expect(movePlace(places, 2, 0)).toEqual([['d'], ['leaf'], ['a', 'b', 'c']]);
    expect(movePlace(places, 0, 2)).toEqual([['a', 'b', 'c'], ['d'], ['leaf']]);
    expect(movePlace(places, 1, 1)).toBe(places);
    // c goes where a is: it plays first in that place.
    expect(movePicture(places, 'c', 'a')).toEqual([['leaf'], ['c', 'a', 'b'], ['d']]);
    // The line is the order and the links stay where they are: leaf moved to the end joins nothing, a takes its place.
    expect(movePicture(places, 'leaf', 'd')).toEqual([['a'], ['b', 'c', 'd'], ['leaf']]);
    expect(movePicture(places, 'a', 'a')).toBe(places);
    expect(sharing(places)).toEqual(['b', 'c']);
  });

  it('KP-14: a picture left out between two: the line links over it, and a move keeps every link and its own mark', () => {
    // Files leaf, x, a, b, c; x is left out and keeps its own mark; a joins leaf over it, c joins b.
    const files = ['leaf', 'x', 'a', 'b', 'c'], shown = ['leaf', 'a', 'b', 'c'], same = ['x', 'a', 'c'];
    const places = placesOf(files, same, shown);
    expect(places).toEqual([['leaf', 'a'], ['b', 'c']]);
    // b moved to where leaf is: the places keep their sizes, nothing is quietly unlinked, x's mark stays.
    const moved = movePicture(places, 'b', 'leaf');
    expect(moved).toEqual([['b', 'leaf'], ['a', 'c']]);
    expect(sameAfter(same, moved)).toEqual(['x', 'leaf', 'c']);
    // Read back from the new Files order and marks, the places are the ones the panel showed.
    const order = ['b', 'x', 'leaf', 'a', 'c'];
    expect(placesOf(order, sameAfter(same, moved), shown.slice().sort((p, q) => order.indexOf(p) - order.indexOf(q)))).toEqual(moved);
    // Two places swapped: the same.
    const swapped = swapPlaces(places, 0, 1);
    expect(sameAfter(same, swapped)).toEqual(['x', 'c', 'a']);
  });
});

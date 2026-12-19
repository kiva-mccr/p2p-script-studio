import { describe, expect, it } from 'vitest';
import { filled, placeOf, topOf } from '../../src/lib/together';

describe('together', () => {
  const file = [0, 100, 160, 300]; // where each place starts in one box
  const look = [0, 40, 200, 500]; // and in the other, taller in places
  it('finds the place and how far through it', () => {
    expect(placeOf(0, file, 400)).toEqual({ place: 0, through: 0 });
    expect(placeOf(130, file, 400)).toEqual({ place: 1, through: 0.5 });
    expect(placeOf(350, file, 400)).toEqual({ place: 3, through: 0.5 });
  });
  it('puts the other box at the same place, the same share through', () => {
    const { place, through } = placeOf(130, file, 400);
    expect(topOf(place, through, look, 900)).toBe(120);
    expect(topOf(3, 0.5, look, 900)).toBe(700);
  });
  it('gives a place that draws nothing no share', () => {
    expect(placeOf(100, [0, 100, 100, 200], 300)).toEqual({ place: 2, through: 0 });
  });
  it('lets a place with no mark join the one before it (a section heading and its first row)', () => {
    const at = filled([0, 50, undefined, 200]);
    expect(at).toEqual([0, 50, 200, 200]);
    expect(placeOf(125, at, 300)).toEqual({ place: 1, through: 0.5 });
  });
});

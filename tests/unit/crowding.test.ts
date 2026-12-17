import { describe, expect, it } from 'vitest';
import { overlap } from '../../src/lib/crowding';

describe('overlap (#780)', () => {
  const box = (left: number, top: number, w = 10, h = 10) => ({ left, top, right: left + w, bottom: top + h });
  it('is true when two boxes share some area', () => expect(overlap(box(0, 0), box(5, 5))).toBe(true));
  it('is false for boxes apart, or only touching', () => {
    expect(overlap(box(0, 0), box(20, 0))).toBe(false);
    expect(overlap(box(0, 0), box(10, 0))).toBe(false);
    expect(overlap(box(0, 0), box(0, 10))).toBe(false);
  });
});

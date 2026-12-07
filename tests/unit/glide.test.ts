import { describe, expect, it } from 'vitest';
import { ease, scrollFor, thumbAt, thumbSize } from '../../src/lib/glide';

describe('gliding scroll bars (UX-17)', () => {
  it('sizes the thumb by how much of the box shows, never under 24 px', () => {
    expect(thumbSize(500, 1000, 400)).toBe(200);
    expect(thumbSize(500, 100000, 400)).toBe(24);
    expect(thumbSize(500, 400, 400)).toBe(400); // nothing to scroll
  });

  it('places the thumb and turns a thumb place back into a scroll', () => {
    const size = thumbSize(500, 1000, 400); // 200: 200 px of track for 500 px of scroll
    expect(thumbAt(0, 500, 1000, 400, size)).toBe(0);
    expect(thumbAt(250, 500, 1000, 400, size)).toBe(100);
    expect(thumbAt(9999, 500, 1000, 400, size)).toBe(200); // past the end stays at the end
    expect(scrollFor(100, 500, 1000, 400, size)).toBe(250);
    expect(scrollFor(-50, 500, 1000, 400, size)).toBe(0);
    expect(scrollFor(900, 500, 1000, 400, size)).toBe(500);
  });

  it('glides a third of the way each frame when close, and lands exactly', () => {
    expect(ease(0, 30, 900)).toBeCloseTo(10.5, 0); // a third, and a little more
    expect(ease(98, 100, 900)).toBe(100); // under 3 px: there
    let at = 0, frames = 0;
    while (at !== 100 && frames < 100) { at = ease(Math.round(at), 100, 900); frames++; }
    expect(at).toBe(100);
    expect(frames).toBeLessThan(12); // a fifth of a second at 60 frames a second
  });

  it('speeds up to catch a fast drag: most of the way when a screenful or more behind', () => {
    expect(ease(0, 3000, 900)).toBeCloseTo(0.85 * 3000);
    expect(ease(3000, 0, 900)).toBeCloseTo(3000 - 0.85 * 3000);
    expect(ease(0, 450, 900) / 450).toBeCloseTo(1 / 3 + 0.25); // half a screen behind
    let at = 0, frames = 0;
    while (at !== 10000 && frames < 100) { at = ease(Math.round(at), 10000, 900); frames++; }
    expect(frames).toBeLessThan(16); // a quarter of a second, for 11 screens
  });
});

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

  it('glides a third of the way each frame and lands exactly', () => {
    expect(ease(0, 300)).toBe(100);
    expect(ease(300, 0)).toBe(200);
    expect(ease(98, 100)).toBe(100); // under 3 px: there
    let at = 0, frames = 0;
    while (at !== 1000 && frames < 100) { at = ease(Math.round(at), 1000); frames++; }
    expect(at).toBe(1000);
    expect(frames).toBeLessThan(20); // about a quarter of a second at 60 frames a second
  });
});

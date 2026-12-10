import { describe, expect, it, vi } from 'vitest';
import { chunked } from '../../src/lib/backwards';

// lib/backwards.ts: a file played backwards is decoded one stretch between key frames at a time: the one at the cut's
// end first (warm), then the one on show, then the one before it in the file; stretches behind are let go.
const image = (at: number) => ({ at, image: { id: at, close() {} } as unknown as ImageBitmap });
const id = (b: ImageBitmap | null) => (b as unknown as { id: number } | null)?.id;
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((resolve) => setTimeout(resolve, 0)); };
const starts = [0, 1, 2, 3]; // a key frame each second, 4 frames a second
const decoder = (asked: number[]) => async (k: number, _gap: number) => (asked.push(k), [0, 0.25, 0.5, 0.75].map((d) => image(k + d)));

describe('chunked', () => {
  it('decodes the warm stretch first, then the one on show and the one before, and hands over the frame at a time', async () => {
    const asked: number[] = [];
    const b = chunked(starts, decoder(asked), () => {});
    b.warm(3.9);
    expect(b.frame(3.9)).toBeNull(); // still coming
    await settle();
    expect(asked).toEqual([3, 2]);
    expect(id(b.frame(3.6))).toBe(3.5);
    expect(id(b.frame(3))).toBe(3);
    // Going back into stretch 2: stretch 1 is decoded next; nothing after it is asked again.
    expect(id(b.frame(2.9))).toBe(2.75);
    await settle();
    expect(asked).toEqual([3, 2, 1]);
  });

  it('asks nothing before it is played or warmed, and closes', async () => {
    const asked: number[] = [];
    let closed = false;
    const b = chunked(starts, decoder(asked), () => (closed = true));
    await settle();
    expect(asked).toEqual([]);
    b.frame(0.2);
    await settle();
    expect(asked).toEqual([0]);
    b.close();
    expect(closed).toBe(true);
    expect(b.frame(0.2)).toBeNull();
  });

  it('behind a fast playhead, skips to the stretch it will be in once decoded, rather than one gone by', async () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    try {
      const asked: number[] = [];
      let finish = () => {};
      const slow = (k: number) => new Promise<{ at: number; image: ImageBitmap }[]>((resolve) => {
        asked.push(k);
        finish = () => resolve([0, 0.5].map((d) => image(k + d)));
      });
      const b = chunked([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], slow, () => {});
      // Going back 4 s a second: a frame every 50 ms, 0.2 s of the file each.
      let t = 9.9;
      b.frame(t);
      for (let i = 0; i < 5; i++) {
        vi.advanceTimersByTime(50);
        b.frame((t -= 0.2));
      }
      vi.advanceTimersByTime(750); // the first stretch took a second to decode
      finish();
      await settle();
      b.frame((t -= 0.2));
      await settle();
      // Stretch 9 first; then, with stretch 8 not there and the decoder a second behind, the one 4 s back is too far
      // (at most two back): 6, not 8.
      expect(asked).toEqual([9, 6]);
    } finally {
      vi.useRealTimers();
    }
  });
});


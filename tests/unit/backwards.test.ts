import { describe, expect, it, vi } from 'vitest';
import { chunked, early, taken } from '../../src/lib/backwards';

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
    const b = chunked(starts, 4, decoder(asked), () => {});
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
    const b = chunked(starts, 4, decoder(asked), () => (closed = true));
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
      const b = chunked([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 10, slow, () => {});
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

  it('hands a long stretch over a part at a time from its end, the part before asked for in time', async () => {
    // One key frame in 8 s (the big example's snowplough, 2026-12-11): the first frame shown backwards was the last
    // of 240 made into pictures. Now only the playhead's next few seconds are, and the part before comes next.
    const asked: [number, number, number][] = [];
    const parts = async (k: number, _gap: number, lo: number, hi: number) => {
      asked.push([k, lo, hi]);
      const frames = [];
      for (let at = 0; at <= hi + 0.001; at += 0.25) if (at >= lo - 0.25 + 0.001) frames.push(image(at));
      return frames;
    };
    vi.useFakeTimers({ toFake: ['performance'] });
    try {
      const b = chunked([0], 8, parts, () => {});
      b.warm(8);
      await settle();
      expect(asked).toEqual([[0, 5, 8]]); // 3 s of playing at 1×, not the whole 8 s
      // Played back at 1×, a frame every 100 ms.
      let t = 8;
      expect(id(b.frame(t))).toBe(8);
      while (t > 6.6) {
        vi.advanceTimersByTime(100);
        b.frame((t -= 0.1));
      }
      expect(asked).toEqual([[0, 5, 8]]);
      while (t > 5.4) {
        vi.advanceTimersByTime(100);
        b.frame((t -= 0.1));
      }
      await settle();
      expect(asked.map((a) => a.map((x) => Math.round(x * 10) / 10))).toEqual([[0, 5, 8], [0, 2, 5]]); // the part before, asked as the playhead nears it
      expect(id(b.frame(3))).toBe(3);
      expect(id(b.frame(7))).toBe(7); // the later part is kept (a jitter of the clock)
    } finally {
      vi.useRealTimers();
    }
  });

  it('starts a stretch anew when the playhead is past the part there, and decodes it whole when the length is unknown', async () => {
    const asked: [number, number, number][] = [];
    const parts = async (k: number, _gap: number, lo: number, hi: number) => (asked.push([k, lo, hi]), [image(Number.isFinite(lo) ? lo : 0)]);
    const b = chunked([0], 8, parts, () => {});
    b.warm(4); // a cut ending at 4 s
    await settle();
    expect(asked).toEqual([[0, 1.25, 4.25]]); // 3 s, to a little past the cut's end
    b.frame(8); // the cut made longer: the part at 8 s is asked for, not the one at 4 s shown for seconds
    await settle();
    expect(asked[1][2]).toBe(8);
    const unknown: [number, number, number][] = [];
    const c = chunked([0], Infinity, async (k, _gap, lo, hi) => (unknown.push([k, lo, hi]), [image(0)]), () => {});
    c.warm(Infinity);
    await settle();
    expect(unknown).toEqual([[0, 0, Infinity]]); // once, whole
  });
});

describe('early', () => {
  it('gives an early decoding to its player once, and not one narrower than asked', async () => {
    // No worker in this test: each opens as null (can't decode), which is enough to follow who gets what.
    early([{ name: 'a.webm', url: 'blob:a', at: 1 }, { name: 'b.webm', url: 'blob:b', at: 1 }]);
    expect(taken('a.webm', 128)).not.toBeNull(); // 640 px wide, asked 128: given
    expect(taken('a.webm', 128)).toBeNull(); // given once
    expect(taken('b.webm', 100000)).toBeNull(); // narrower than asked: closed, the player opens its own
    early([]);
  });
});

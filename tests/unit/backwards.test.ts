import { describe, expect, it } from 'vitest';
import { chunked } from '../../src/lib/backwards';

// lib/backwards.ts: a file played backwards is decoded in half-second chunks, the one on show first, then the ones
// before it in the file; chunks behind are let go.
const canvasOf = (at: number) => ({ at, canvas: { id: at } as unknown as HTMLCanvasElement });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('chunked', () => {
  it('decodes the chunk on show, then the earlier ones, and hands over the frame at a time', async () => {
    const asked: number[] = [];
    const b = chunked(async (k) => {
      asked.push(k);
      return [0, 0.1, 0.2, 0.3, 0.4].map((d) => canvasOf(+(k * 0.5 + d).toFixed(2)));
    }, () => {});
    expect(b.frame(2.75)).toBeNull(); // still coming
    for (let i = 0; i < 5; i++) await settle();
    expect(asked).toEqual([5, 4, 3]);
    expect((b.frame(2.75) as unknown as { id: number }).id).toBe(2.7);
    expect((b.frame(2.5) as unknown as { id: number }).id).toBe(2.5);
    // Going back into chunk 4: chunk 2 is decoded next; nothing after the one just played is asked again.
    expect((b.frame(2.45) as unknown as { id: number }).id).toBe(2.4);
    for (let i = 0; i < 5; i++) await settle();
    expect(asked).toEqual([5, 4, 3, 2]);
  });

  it('keeps the warm chunk for a loop, and closes', async () => {
    const asked: number[] = [];
    let closed = false;
    const b = chunked(async (k) => (asked.push(k), [canvasOf(k * 0.5)]), () => (closed = true));
    b.warm(1.9);
    b.frame(0.2);
    for (let i = 0; i < 5; i++) await settle();
    expect(asked).toEqual([0, 3]);
    b.close();
    expect(closed).toBe(true);
    expect(b.frame(0.2)).toBeNull();
  });
});

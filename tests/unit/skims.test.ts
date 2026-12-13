import { describe, expect, it, vi } from 'vitest';

// Reuse a file's skims (lib/skims.ts) with the worker faked: each ask answers at once with stills that can be closed.
const asks: number[][] = [];
let working = true;
vi.mock('../../src/lib/frames', () => ({
  stillsAt: async (_file: Blob, at: number[]) => {
    asks.push(at);
    return working ? at.map(() => ({ width: 4, height: 4, closed: false, close() { this.closed = true; } })) : null;
  },
}));
const { skimOf, nearest } = await import('../../src/lib/skims');
const settle = () => new Promise((r) => setTimeout(r, 0));
type Fake = { closed: boolean };

describe('skimOf (KP-28)', () => {
  it('drops the oldest past 24 and closes its stills; asked again, the first is made afresh and drawn', async () => {
    const first = skimOf('v0', new Blob(), 10, 10, 100, 0);
    await settle();
    const old = nearest(first, 0) as unknown as Fake;
    expect(old.closed).toBe(false);
    for (let i = 1; i <= 24; i++) skimOf(`v${i}`, new Blob(), 10, 10, 100, 0);
    expect(old.closed).toBe(true);
    const again = skimOf('v0', new Blob(), 10, 10, 100, 0);
    expect(again).not.toBe(first);
    await settle();
    expect((nearest(again, 0) as unknown as Fake).closed).toBe(false);
    expect(skimOf('v0', new Blob(), 10, 10, 100, 0)).toBe(again); // kept now
  });

  it('a skim whose first still could not be made is not kept: the next ask tries again', async () => {
    working = false;
    const broken = skimOf('w0', new Blob(), 10, 10, 100, 0);
    await settle();
    expect(broken.failed).toBe(true);
    working = true;
    const again = skimOf('w0', new Blob(), 10, 10, 100, 0);
    expect(again).not.toBe(broken);
    await settle();
    expect(nearest(again, 0)).not.toBeNull();
  });
});

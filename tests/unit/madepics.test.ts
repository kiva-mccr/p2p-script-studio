import { describe, expect, it, vi } from 'vitest';
import { forgetMade, isShared, madeOnce, stampOf } from '../../src/lib/madepics';

// Pictures made once and shared (lib/madepics.ts): made the first time only, failures tried again, freed on forget.
describe('madeOnce', () => {
  it('makes a value once and shares it; a changed file is a new key', async () => {
    const make = vi.fn(async () => ({ url: 'blob:a' }));
    const free = vi.fn();
    const a = await madeOnce('k1', make, free), b = await madeOnce('k1', make, free);
    expect(a).toBe(b);
    expect(make).toHaveBeenCalledTimes(1);
    expect(isShared(a)).toBe(true);
    expect(isShared({ url: 'blob:a' })).toBe(false);
    const file = new File(['x'], 'p.png', { lastModified: 5 });
    expect(stampOf(file)).toBe('1:5');
  });

  it('a failed make is forgotten, so the next ask tries again', async () => {
    let n = 0;
    const make = async () => (++n === 1 ? Promise.reject(new Error('no')) : { n });
    await expect(madeOnce('k2', make, () => {})).rejects.toThrow('no');
    await new Promise((r) => setTimeout(r));
    expect(await madeOnce('k2', make, () => {})).toEqual({ n: 2 });
  });

  it('forgetting frees each kept value and makes it again next time', async () => {
    const free = vi.fn();
    const make = vi.fn(async () => ({ url: 'blob:b' }));
    const first = await madeOnce('k3', make, free);
    forgetMade();
    await new Promise((r) => setTimeout(r));
    expect(free).toHaveBeenCalledWith(first);
    await madeOnce('k3', make, free);
    expect(make).toHaveBeenCalledTimes(2);
  });

  it('KP-97: a make that came back empty is forgotten, so the next ask tries again', async () => {
    let n = 0;
    const make = vi.fn(async () => (++n === 1 ? null : { url: 'blob:c' }));
    expect(await madeOnce('k4', make, () => {})).toBeNull();
    await new Promise((r) => setTimeout(r));
    expect(await madeOnce('k4', make, () => {})).toEqual({ url: 'blob:c' });
    expect(make).toHaveBeenCalledTimes(2);
  });
});

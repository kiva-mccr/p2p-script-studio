import { describe, expect, it, vi } from 'vitest';
import { lazy } from '../../src/lib/lazy';

describe('lazy (IM-1)', () => {
  it('fetches once and shares the result', async () => {
    const load = vi.fn(async () => 'screen');
    const get = lazy(load, () => {});
    expect(await get()).toBe('screen');
    expect(await get()).toBe('screen');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('a failed fetch calls failed, is forgotten, and the next try fetches again', async () => {
    let tries = 0;
    const failed = vi.fn();
    const get = lazy(async () => {
      if (++tries === 1) throw new Error('offline');
      return 'screen';
    }, failed);
    await expect(get()).rejects.toThrow('offline');
    expect(failed).toHaveBeenCalledTimes(1);
    expect(await get()).toBe('screen');
    expect(tries).toBe(2);
  });
});

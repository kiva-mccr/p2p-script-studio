import { describe, expect, it, vi } from 'vitest';
import { claim } from '../../src/lib/onesound';

describe('one sound at a time (AU-13)', () => {
  it('pauses the one playing before when another starts, and not itself', () => {
    const a = { pause: vi.fn() }, b = { pause: vi.fn() };
    claim(a);
    claim(a);
    expect(a.pause).not.toHaveBeenCalled();
    claim(b);
    expect(a.pause).toHaveBeenCalledOnce();
    expect(b.pause).not.toHaveBeenCalled();
  });
});

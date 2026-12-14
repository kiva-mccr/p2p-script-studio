import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { patience } from '../../src/lib/patience';

// KP-44 (Kiva's pick A, 2026-12-14): "Loading videos…" flashed in beside View for one frame at each cut.
describe('patience', () => {
  let shown: boolean[];
  beforeEach(() => (vi.useFakeTimers(), (shown = [])));
  afterEach(() => vi.useRealTimers());
  const make = () => patience(500, 1000, (on) => shown.push(on));

  it('work that ends within the wait shows nothing', () => {
    const p = make();
    p.busy(true);
    vi.advanceTimersByTime(13);
    p.busy(false);
    vi.advanceTimersByTime(5000);
    expect(shown).toEqual([]);
  });

  it('slow work shows after the wait and stays at least a while once shown', () => {
    const p = make();
    p.busy(true);
    vi.advanceTimersByTime(499);
    expect(shown).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([true]);
    vi.advanceTimersByTime(100);
    p.busy(false);
    vi.advanceTimersByTime(899);
    expect(shown).toEqual([true]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([true, false]);
  });

  it('long work hides as soon as it ends', () => {
    const p = make();
    p.busy(true);
    vi.advanceTimersByTime(3000);
    p.busy(false);
    vi.advanceTimersByTime(0);
    expect(shown).toEqual([true, false]);
  });

  it('busy again while it stays keeps it on, with no flicker', () => {
    const p = make();
    p.busy(true);
    vi.advanceTimersByTime(600);
    p.busy(false);
    vi.advanceTimersByTime(200);
    p.busy(true);
    vi.advanceTimersByTime(2000);
    expect(shown).toEqual([true]);
  });

  it('stop hides at once and forgets the wait', () => {
    const p = make();
    p.busy(true);
    p.stop();
    vi.advanceTimersByTime(5000);
    expect(shown).toEqual([]);
    p.busy(true);
    vi.advanceTimersByTime(500);
    p.stop();
    expect(shown).toEqual([true, false]);
  });
});

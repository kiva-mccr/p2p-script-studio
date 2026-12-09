import { afterEach, describe, expect, it, vi } from 'vitest';
import { quiet, touched } from '../../src/lib/quiet';

describe('quiet (CR-5)', () => {
  afterEach(() => vi.useRealTimers());

  it('waits until the person has left the page alone for the time given, starting again at each touch', async () => {
    vi.useFakeTimers();
    touched();
    let done = false;
    void quiet(undefined, 1000).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(900);
    touched(); // a key 0.9 s in: a full second from here
    await vi.advanceTimersByTimeAsync(900);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toBe(true);
    await quiet(undefined, 1000); // still quiet: at once
  });

  it('gives up waiting when stopped', async () => {
    vi.useFakeTimers();
    touched();
    const stop = new AbortController();
    let done = false;
    void quiet(stop.signal, 1000).then(() => (done = true));
    stop.abort();
    await vi.advanceTimersByTimeAsync(1000);
    expect(done).toBe(true);
  });
});

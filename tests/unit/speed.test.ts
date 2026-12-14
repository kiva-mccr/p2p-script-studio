import { beforeEach, describe, expect, it } from 'vitest';
import { placeOf, playback, rateText, readRate, release, setRate, stopAt } from '../../src/lib/speed.svelte';
import { Player } from '../../src/lib/play.svelte';

describe('playback speed (AU-15)', () => {
  beforeEach(() => setRate(1));
  it('writes a speed with two places, so it never changes width', () => {
    expect([1, 1.25, 0.5, 4].map(rateText)).toEqual(['1.00×', '1.25×', '0.50×', '4.00×']);
  });
  it('reads a typed speed from 0.25 to 4, with or without ×, to two places', () => {
    expect(readRate('1.5')).toBe(1.5);
    expect(readRate(' 2× ')).toBe(2);
    expect(readRate('1.333x')).toBe(1.33);
    expect(readRate('.25')).toBe(0.25);
    expect(readRate('5')).toBe('Speeds go from 0.25× to 4.00×.');
    expect(readRate('0.1')).toBe('Speeds go from 0.25× to 4.00×.');
    expect(readRate('fast')).toBe('Type a speed as a number, like 1.5.');
    expect(readRate('')).toBe('Type a speed as a number, like 1.5.');
  });
  it("reads a clip's typed speed within its own, wider bounds (uncapped, 2026-12-14)", () => {
    expect(readRate('40', 0.05, 1000)).toBe(40);
    expect(readRate('0.0667', 0.05, 1000)).toBe(0.067);
    expect(readRate('0.01', 0.05, 1000)).toBe('Speeds go from 0.05× to 1000.00×.');
    expect(readRate('0', 0.05, 1000)).toBe('Speeds go from 0.05× to 1000.00×.');
    expect(readRate('-2', 0.05, 1000)).toBe('Speeds go from 0.05× to 1000.00×.');
    expect(placeOf(40)).toBe(8);
    expect([0.067, 0.05, 40].map(rateText)).toEqual(['0.067×', '0.05×', '40.00×']); // as written, so typed back unchanged // past the last stop: the thumb at the end, not the start
  });
  it('puts the stops evenly on the slider, a typed speed between two', () => {
    expect([0.25, 1, 2, 4].map(placeOf)).toEqual([0, 3, 6, 8]);
    expect(placeOf(1.3)).toBeCloseTo(4.2);
    expect([0, 2.6, 5.4, 9].map(stopAt)).toEqual([0.25, 1, 1.5, 4]);
  });
  it("holds the top bar's badge while the slider is dragged (kept in this browser: speed.spec.ts)", () => {
    setRate(2, true);
    expect([playback.rate, playback.shown]).toEqual([2, 1]);
    release();
    expect(playback.shown).toBe(2);
  });
  it('a silent row passes at the speed', async () => {
    setRate(4);
    const player = new Player();
    await player.start({} as FileSystemDirectoryHandle, [{ id: 'a', seconds: 10, take: false, start: 0 }]);
    await new Promise((r) => setTimeout(r, 500));
    expect(player.elapsed).toBeGreaterThan(1.5); // about 2 s of the row in half a second
    expect(player.elapsed).toBeLessThan(2.6);
    player.stop();
  });
});

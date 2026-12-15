import { describe, expect, it } from 'vitest';
import { stretch } from '../../src/lib/stretch';

const RATE = 48000;
const tone = (hz: number, seconds: number) => Float32Array.from({ length: RATE * seconds }, (_, i) => Math.sin((2 * Math.PI * hz * i) / RATE));
// The pitch, from the upward zero crossings in the middle of the sound (away from its ends).
function pitch(x: Float32Array): number {
  const from = Math.floor(x.length * 0.2);
  const to = Math.floor(x.length * 0.8);
  let ups = 0;
  for (let i = from + 1; i < to; i++) if (x[i - 1] < 0 && x[i] >= 0) ups++;
  return ups / ((to - from) / RATE);
}
const rms = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

describe('stretch (AU-15: faster or slower at the same pitch)', () => {
  it.each([0.25, 0.5, 1.5, 2, 4])('at %s× it lasts 1/rate as long, at the same pitch and loudness', (rate) => {
    const [out] = stretch([tone(220, 2)], RATE, rate);
    expect(out.length).toBe(Math.round((RATE * 2) / rate));
    expect(pitch(out)).toBeGreaterThan(220 * 0.97);
    expect(pitch(out)).toBeLessThan(220 * 1.03);
    const middle = out.subarray(Math.floor(out.length * 0.2), Math.floor(out.length * 0.8));
    expect(rms(middle)).toBeGreaterThan(0.707 * 0.9);
    expect(rms(middle)).toBeLessThan(0.707 * 1.1);
  });
  // A clip's speed is uncapped (2026-12-14): its sound in the export is stretched far past 4× and under 0.25× too.
  it.each([0.05, 40])('at %s× (a clip past the old limits) it lasts 1/rate as long', (rate) => {
    // One second of sound, not four: at 0.05× four took 4.7 s with the test floor's coverage on, against Vitest's 5 s (LK-3).
    const [out] = stretch([tone(220, 1)], RATE, rate);
    expect(out.length).toBe(Math.round(RATE / rate));
    expect(out.every(Number.isFinite)).toBe(true);
  });
  it('at 1× it is a copy', () => {
    const x = tone(220, 0.1);
    const [out] = stretch([x], RATE, 1);
    expect(out).toEqual(x);
    expect(out).not.toBe(x);
  });
  it('keeps every channel, cut at the same places', () => {
    const a = tone(220, 1);
    const [l, r] = stretch([a, a.map((v) => -v)], RATE, 2);
    expect(r.length).toBe(l.length);
    expect(r.every((v, i) => Math.abs(v + l[i]) < 1e-6)).toBe(true);
  });
  it('takes nothing as nothing', () => {
    expect(stretch([new Float32Array(0)], RATE, 2)[0].length).toBe(0);
  });
});

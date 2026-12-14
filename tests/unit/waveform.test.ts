import { describe, expect, it } from 'vitest';
import { BAR_EVERY, evenBars, keptPeaks, peaksOf, wavePath } from '../../src/lib/waveform';
import { waveOf } from '../../src/lib/cleanup.svelte';
import { cleaned } from '../../src/lib/voiceexport';

describe('waveform', () => {
  it('takes the loudest sample of each part, the loudest part as 1', () => {
    const samples = new Float32Array([0.1, -0.2, 0.4, -0.1, 0, 0.05, -0.8, 0.2]);
    expect(peaksOf(samples, 4).map((p) => +p.toFixed(3))).toEqual([0.25, 0.5, 0.063, 1]);
  });

  it('never makes more bars than samples', () => {
    expect(peaksOf(new Float32Array([0.5, 0.5]), 200)).toHaveLength(2);
  });

  it('draws one bar per peak around the middle', () => {
    expect(wavePath([1, 0])).toBe('M25.00 2.0V38.0M75.00 19.4V20.6');
  });

  // AR-5c: the waveform kept in the take's JSON draws as the decoded take did, cropped and evened out as set.
  it('draws a kept waveform as the decoded take, cropped and evened out', () => {
    const rate = 16000, samples = new Float32Array(rate * 4);
    for (let i = 0; i < samples.length; i++) samples[i] = i > rate * 0.5 && i < rate * 3.5 ? 0.3 * Math.sin(i / 3) * (1 + Math.sin(i / 4000)) / 2 : 0.001;
    const take = { by: 'A', at: 1, seconds: 4, text: '', from: 0.4, to: 3.6, gain: 1.5, ride: [1, 1.2, 0.8, 1, 1.1, 0.9, 1, 1] };
    const wave = waveOf(samples, rate);
    expect(wave).toHaveLength(160); // 40 a second
    expect(wave.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000)).toBe(true);
    for (const how of [{ crop: true, level: true, noise: true }, { crop: false, level: false, noise: true }]) {
      const kept = keptPeaks({ ...take, wave }, 100, how);
      const decoded = peaksOf(cleaned(samples, { ...take, from: how.crop ? take.from : undefined, to: how.crop ? take.to : undefined, gain: how.level ? take.gain : undefined, ride: how.level ? take.ride : undefined }, rate), 100);
      expect(Math.abs(kept.length - decoded.length)).toBeLessThanOrEqual(30);
      // Bar for bar, as near as the steps allow: each bar against the decoded take's at the same place, give or take
      // a bar (a step of the kept waveform can straddle the start of the speech).
      for (let b = 0; b < kept.length; b++) {
        const at = Math.floor(((b + 0.5) / kept.length) * decoded.length);
        const near = [at - 1, at, at + 1].filter((i) => i >= 0 && i < decoded.length).map((i) => Math.abs(kept[b] - decoded[i]));
        expect(Math.min(...near)).toBeLessThan(0.1);
      }
    }
  });

  it('a kept waveform whole is as loud as its loudest step', () => {
    expect(keptPeaks({ by: '', at: 0, seconds: 1, text: '', wave: [0, 500, 250] }, 200, { crop: true, level: true, noise: true })).toEqual([0, 1, 0.5]);
  });

  // Kiva 2026-12-14: a short take's 200 bars melted into a solid shape, a long take's thinned to lines.
  it('spaces the bars the same on screen whatever the take length or zoom', () => {
    const short = Array.from({ length: 80 }, (_, i) => (i % 7) / 6), long = Array.from({ length: 2400 }, (_, i) => (i % 9) / 8);
    for (const peaks of [short, long]) {
      for (const px of [30, 90, 600, 3000]) {
        const bars = evenBars(peaks, px);
        expect(bars).toHaveLength(Math.floor(px / BAR_EVERY));
        expect(Math.max(...bars)).toBe(1);
      }
    }
    expect(evenBars(short, 2)).toEqual([]);
    expect(evenBars([], 300)).toEqual([]);
  });

  it('keeps the loudest of each part when narrow, and repeats a peak when zoomed far in', () => {
    expect(evenBars([0.2, 1, 0.5, 0.1, 0, 0.4], 9).map((p) => +p.toFixed(3))).toEqual([1, 0.5, 0.4]);
    expect(evenBars([1, 0.5], 12)).toEqual([1, 1, 0.5, 0.5]);
  });

  it('a kept waveform at full detail is one bar per step', () => {
    expect(keptPeaks({ by: '', at: 0, seconds: 1, text: '', wave: [0, 500, 250, 1000] }, Number.MAX_SAFE_INTEGER, { crop: true, level: true, noise: true })).toHaveLength(4);
  });
});

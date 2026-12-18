import { describe, expect, it } from 'vitest';
import { looksStitched, readStitch, readWith, solve, strained, wordTime, wouldLoop, writeStitch, type Scene, type Top } from '../../src/lib/stitch';

// Stitches, step 1: a clip on top's ends held on to words, row edges and other clips, so re-timing is automatic.
const say = (text: string, seconds: number) => text.split(' ').map((word, i, all) => ({ word, start: (i * seconds) / all.length }));
const scene = (len2 = 6): Scene => ({
  rows: [
    { id: 'a1', start: 0, seconds: len2, words: say('Water rises from the sea as vapour, cools into clouds, as rain', len2) },
    { id: 'a2', start: len2, seconds: 4, words: say('Clouds gather and lightning cracks', 4) },
  ],
  shots: [{ path: 'river.mp4', start: 0, seconds: len2 }, { path: 'clouds.mp4', start: len2, seconds: 4 }],
  total: len2 + 4,
});
const sun = (stitch: Top['stitch'], more: Partial<Top> = {}): Top => ({ key: 'a1:0', path: 'sun.mp4', row: 'a1', start: 1, natural: 3, video: true, stitch, ...more });

describe('the words a stitch is written in', () => {
  it('reads and writes both ends, a repeated word, another row, row edges and clip ends', () => {
    for (const text of ['from "rises" to "clouds" fits', 'from "as" #2 to "lightning" in row a2', 'from row start to row a2 end', 'from end of sun.mp4', 'to start of "my clip, 2.mp4" fits']) {
      const { stitch, rest } = readStitch(text);
      expect(rest).toBe('');
      expect(writeStitch(stitch)).toBe(text);
    }
    expect(readStitch('from "rises" to "clouds" fits').stitch).toEqual({ from: { kind: 'word', word: 'rises' }, to: { kind: 'word', word: 'clouds' }, fits: true });
    expect(readStitch('from row start').stitch).toEqual({ from: { kind: 'row', edge: 'start' } });
    expect(readStitch('to end of "a b.mp4"').stitch).toEqual({ to: { kind: 'clip', edge: 'end', path: 'a b.mp4' } });
  });
  it('leaves today’s words alone: a time is not a stitch', () => {
    expect(readStitch('from 1.5 s for 6 s top left small')).toEqual({ stitch: null, rest: 'from 1.5 s for 6 s top left small' });
    expect(readStitch('for 3 s fits')).toEqual({ stitch: null, rest: 'for 3 s fits' });
    expect(readStitch('from 1 s for 3 s from "rises" to "clouds" over run-on')).toEqual({ stitch: { from: { kind: 'word', word: 'rises' }, to: { kind: 'word', word: 'clouds' } }, rest: 'from 1 s for 3 s over run-on' });
    expect(writeStitch(null)).toBe('');
    expect(writeStitch({ fits: true })).toBe('');
  });
});

describe('what the stitches work out', () => {
  const rises = { kind: 'word', word: 'rises' } as const, clouds = { kind: 'word', word: 'clouds' } as const;
  it('fits a clip between two words, and follows when the row is recorded again', () => {
    const at = (len: number) => solve([sun({ from: rises, to: clouds, fits: true })], scene(len)).get('a1:0')!;
    expect(at(6)).toMatchObject({ start: 0.5, seconds: 4, pace: 0.75, hold: 0, cut: 0, lost: [] });
    expect(at(9)).toMatchObject({ start: 0.75, seconds: 6, pace: 0.5 });
    expect(at(3).pace).toBeCloseTo(1.5);
    expect(strained(at(3).pace)).toBe(false);
    expect(strained(3 / 0.9)).toBe(true);
  });
  it('keeping its speed, it holds its last frame, leaves, or loses its end', () => {
    const tops = [sun({ from: rises, to: clouds })];
    expect(solve(tops, scene(6)).get('a1:0')).toMatchObject({ start: 0.5, seconds: 4, pace: 1, hold: 1, cut: 0 });
    expect(solve(tops, scene(6), 'leave').get('a1:0')).toMatchObject({ seconds: 3, hold: 0 });
    expect(solve(tops, scene(3)).get('a1:0')).toMatchObject({ start: 0.25, seconds: 2, pace: 1, cut: 1 });
  });
  it('a picture simply shows from one stitch to the other', () => {
    expect(solve([sun({ from: rises, to: { kind: 'row', edge: 'end', row: 'a2' } }, { video: false })], scene()).get('a1:0')).toMatchObject({ start: 0.5, seconds: 9.5, pace: 1, hold: 0 });
  });
  it('one end stitched: the other stays as today', () => {
    expect(solve([sun({ from: clouds })], scene()).get('a1:0')).toMatchObject({ start: 4.5, seconds: 3 });
    expect(solve([sun({ to: clouds, fits: true })], scene()).get('a1:0')).toMatchObject({ start: 1, seconds: 3.5 });
  });
  it('a clip follows another clip’s end, a chain worked out in any order', () => {
    const arrow: Top = { key: 'a1:1', path: 'arrow.png', row: 'a1', start: 2, natural: 3, video: false, stitch: { from: { kind: 'clip', edge: 'end', path: 'sun.mp4' }, to: { kind: 'clip', edge: 'start', path: 'clouds.mp4' } } };
    const out = solve([arrow, sun({ from: rises, to: clouds, fits: true })], scene());
    expect(out.get('a1:1')).toMatchObject({ start: 4.5, seconds: 1.5, lost: [] });
    expect([...out.keys()]).toEqual(['a1:0', 'a1:1']);
  });
  it('says the nth time a word is said, a phrase by its first word, and a word in another row', () => {
    expect(wordTime(scene(), { kind: 'word', word: 'as', nth: 2 }, 'a1')).toBeCloseTo(5);
    expect(wordTime(scene(), { kind: 'word', word: 'the SEA' }, 'a1')).toBeCloseTo(1.5);
    expect(wordTime(scene(), { kind: 'word', word: 'Vapour' }, 'a1')).toBeCloseTo(3);
    expect(wordTime(scene(), { kind: 'word', word: 'lightning', row: 'a2' }, 'a1')).toBeCloseTo(8.4);
    expect(wordTime(scene(), { kind: 'word', word: 'snow' }, 'a1')).toBeUndefined();
  });
  it('a stitch that lost its word stays where the clip plays today, flagged', () => {
    expect(solve([sun({ from: { kind: 'word', word: 'snow' }, to: { kind: 'row', edge: 'end', row: 'gone' }, fits: true })], scene()).get('a1:0')).toMatchObject({ start: 1, seconds: 3, pace: 1, lost: ['start', 'end'] });
  });
  it('an end before its start is left out, and nothing runs past the video’s end', () => {
    expect(solve([sun({ from: clouds, to: rises, fits: true })], scene()).get('a1:0')).toMatchObject({ start: 4.5, seconds: 3, back: true, pace: 1 });
    expect(solve([sun({ from: { kind: 'row', edge: 'end', row: 'a2' } })], scene()).get('a1:0')).toMatchObject({ start: 10, seconds: 0 });
  });
  it('a loop is refused before it is made, and one typed by hand is left out', () => {
    const a = sun({ from: { kind: 'clip', edge: 'end', path: 'arrow.png' } });
    const b: Top = { key: 'a1:1', path: 'arrow.png', row: 'a1', start: 5, natural: 2, video: false, stitch: { from: { kind: 'clip', edge: 'end', path: 'sun.mp4' } } };
    expect(wouldLoop([sun(null), b], 'a1:0', { kind: 'clip', edge: 'end', path: 'arrow.png' })).toBe(true);
    expect(wouldLoop([sun(null), { ...b, stitch: null }], 'a1:0', { kind: 'clip', edge: 'end', path: 'arrow.png' })).toBe(false);
    expect(wouldLoop([a, b], 'a1:0', { kind: 'word', word: 'rises' })).toBe(false);
    const out = solve([a, b], scene());
    expect(out.get('a1:1')).toMatchObject({ start: 5, loop: true, lost: [] });
    expect(out.get('a1:0')).toMatchObject({ start: 7, loop: false });
  });

  it('works each end out on its own: following a clip’s start while it follows your end is no loop', () => {
    const a = sun({ to: { kind: 'clip', edge: 'end', path: 'arrow.png' } });
    const b: Top = { key: 'a1:1', path: 'arrow.png', row: 'a1', start: 5, natural: 3, video: false, stitch: { from: { kind: 'clip', edge: 'start', path: 'sun.mp4' } } };
    const out = solve([a, b], scene());
    expect(out.get('a1:1')).toMatchObject({ start: 1, seconds: 3, loop: false });
    expect(out.get('a1:0')).toMatchObject({ start: 1, seconds: 3, loop: false });
    expect(wouldLoop([a, { ...b, stitch: null }], 'a1:1', { kind: 'clip', edge: 'start', path: 'sun.mp4' })).toBe(false);
  });
  it('a lost end plays its own `for`, cut by ` stops`, and the clip after it follows that', () => {
    const a = sun({ from: { kind: 'word', word: 'rises' }, to: { kind: 'word', word: 'snow' } }, { natural: 10, plain: 4, stops: 3 });
    const b: Top = { key: 'a1:1', path: 'arrow.png', row: 'a1', start: 5, natural: 2, video: false, stitch: { from: { kind: 'clip', edge: 'end', path: 'sun.mp4' } } };
    const out = solve([a, b], scene());
    expect(out.get('a1:0')).toMatchObject({ start: 0.5, seconds: 2.5, lost: ['end'] });
    expect(out.get('a1:1')!.start).toBeCloseTo(3);
  });
});

describe('paths that read like a stitch', () => {
  const RE = /^("[^"]+"|.+?)(?: for (\d+) s)?$/;
  it('reads a path with spaces as a path, and quotes one that would read as a stitch', () => {
    expect(readWith('Walk to row end.png', RE)).toMatchObject({ stitch: null, m: expect.arrayContaining(['Walk to row end.png']) });
    expect(readWith('Interview from start of shoot.mp4 for 3 s', RE).stitch).toBeNull();
    expect(readWith('"go to row end.mp4" from "rises"', RE)).toMatchObject({ stitch: { from: { kind: 'word', word: 'rises' } } });
    expect(readWith('sun.mp4 for 3 s to end of arrow.png fits', RE)).toMatchObject({ stitch: { to: { kind: 'clip', edge: 'end', path: 'arrow.png' }, fits: true } });
    expect(looksStitched('Interview from start of shoot.mp4')).toBe(true);
    expect(looksStitched('assets/sun.mp4')).toBe(false);
  });
});

describe('fitting with its end free', () => {
  it('fills its own `for` when its end is free (a dragged end on Fits)', () => {
    const t: Top = { key: 'a1:0', path: 'sun.mp4', row: 'a1', start: 1, natural: 3, plain: 6, video: true, stitch: { from: { kind: 'word', word: 'rises' }, fits: true } };
    expect(solve([t], scene()).get('a1:0')).toMatchObject({ start: 0.5, seconds: 6, pace: 0.5 });
    expect(solve([{ ...t, stitch: { from: { kind: 'word', word: 'rises' } } }], scene()).get('a1:0')).toMatchObject({ seconds: 6, pace: 1 });
  });
});

// SW-4 (Kiva's go 2026-12-18 14:46Z): a gap on a stitch, and a share of a row for rows with nothing said.
describe('a gap on a stitch and a share of a row (SW-4)', () => {
  it('reads and writes a gap before or after any anchor, and a share of a row', () => {
    for (const text of ['from 0.3 s before "rises" to 1 s after "clouds" fits', 'from 0.5 s after row start to 2 s before row a2 end', 'from halfway through its row', 'to 25% through row a2', 'from 1.25 s after halfway through row a2 to 0.2 s before end of sun.mp4']) {
      const { stitch, rest } = readStitch(text);
      expect(rest).toBe('');
      expect(writeStitch(stitch)).toBe(text);
    }
    expect(readStitch('from 0.3 s before "rises"').stitch).toEqual({ from: { kind: 'word', word: 'rises', by: -0.3 } });
    expect(readStitch('from halfway through its row to "x"').stitch).toEqual({ from: { kind: 'part', share: 0.5 }, to: { kind: 'word', word: 'x' } });
    expect(readStitch('to 30% through row a2 fits').stitch).toEqual({ to: { kind: 'part', share: 0.3, row: 'a2' }, fits: true });
  });
  it('leaves stitches without a gap and today’s times exactly as they were', () => {
    expect(readStitch('from 1.5 s for 6 s from "rises"')).toEqual({ stitch: { from: { kind: 'word', word: 'rises' } }, rest: 'from 1.5 s for 6 s' });
    expect(readStitch('from 0 s before "rises"').stitch).toEqual({ from: { kind: 'word', word: 'rises' } });
    expect(writeStitch({ from: { kind: 'word', word: 'rises', by: 0 } })).toBe('from "rises"');
  });
  it('times a gap and a share, and follows the row when it changes length', () => {
    const rises = { kind: 'word', word: 'rises' } as const;
    const at = (len: number, stitch: Top['stitch']) => solve([sun(stitch)], scene(len)).get('a1:0')!;
    expect(at(6, { from: { ...rises, by: -0.3 } }).start).toBeCloseTo(0.2);
    expect(at(6, { from: { ...rises, by: 0.5 } }).start).toBeCloseTo(1);
    expect(at(6, { from: { kind: 'part', share: 0.5 } }).start).toBeCloseTo(3);
    expect(at(10, { from: { kind: 'part', share: 0.5 } }).start).toBeCloseTo(5);
    expect(at(6, { from: { kind: 'part', share: 0.5, row: 'a2' } }).start).toBeCloseTo(8);
    expect(at(6, { from: { kind: 'row', edge: 'start' }, to: { kind: 'part', share: 0.5, by: 1 }, fits: true })).toMatchObject({ start: 0, seconds: 4, pace: 0.75 });
    expect(at(6, { from: { kind: 'part', share: 0.5, row: 'zz' } }).lost).toEqual(['start']);
  });
});
describe('SW-4 review fixes', () => {
  it('reads a share of its own row back with the clip’s other words after it, and never starts before 0 s', () => {
    expect(readStitch('from halfway through its row top left small stops')).toEqual({ stitch: { from: { kind: 'part', share: 0.5 } }, rest: 'top left small stops' });
    expect(solve([sun({ from: { kind: 'row', edge: 'start', by: -2 } })], scene()).get('a1:0')!.start).toBe(0);
  });
});

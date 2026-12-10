import { describe, expect, it } from 'vitest';
import { judge, type Seen } from '../speedpictures/numbered';

// The numbered-clip run's judge (tests/speedpictures): a made-up run of readings, one a 60th of a second.
const run = (list: (number | 'black' | 'other' | 'mixed' | `b${number}`)[]): Seen[] => list.map((v, i) => {
  const t = Math.round(i * 16.7);
  if (typeof v === 'number') return { t, clip: 'a', n: v, what: 'frame' };
  if (v[0] === 'b' && v !== 'black') return { t, clip: 'b', n: Number(v.slice(1)), what: 'frame' };
  return { t, clip: '', n: -1, what: v as 'black' | 'other' | 'mixed' };
});
const times = <T,>(n: number, v: T) => Array.from({ length: n }, () => v);

describe('the numbered-clip run: judging what the screen showed', () => {
  it('counts frames shown, passed over and out of order, the stand on the first frame and the longest hold', () => {
    const got = judge(run([...times(15, 0), 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 4, 6, 6, 7, 7, ...times(20, 7), 0]), true);
    expect(got).toMatchObject({ shown: 6, due: 8, skipped: 2, backwards: 1, start: '251', jump: 2, longest: 101, black: 0, mixed: 0, cut: '-' });
  });

  it('a reversed clip runs down, and going back to its start when the script ends is not part of it', () => {
    const got = judge(run([9, 9, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0, 9]), false);
    expect(got).toMatchObject({ shown: 10, due: 10, skipped: 0, backwards: 0, jump: 0 });
  });

  it('says what was on screen between two shots, and the frame the next one starts on', () => {
    const got = judge(run([...times(10, 1), 2, 3, 'black', 'black', 'mixed', ...times(8, 'b2' as const), 'b3', 'b4']), true);
    expect(got.cut).toBe('clip a to clip b: 2 black, 1 mixed (67 ms), starts on frame 2');
    expect(got).toMatchObject({ black: 2, mixed: 1 });
    expect(judge(run([...times(10, 'other' as const), ...times(8, 'b0' as const), 'b1']), true).cut).toBe('photo to clip b: clean, starts on frame 0');
  });
});

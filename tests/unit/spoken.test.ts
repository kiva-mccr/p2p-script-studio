import { describe, expect, it, vi } from 'vitest';
vi.stubGlobal('__SEALED__', false);
const { spokenAt, spokenTimes, timingNote } = await import('../../src/lib/spoken');

// AU-14: when each word of a row is lit, only from what the speech model heard.
const take = (words: [string, number, number?][], crop = {}) => ({ by: 'Sam', at: 1, seconds: 4, text: '', words, ...crop });

describe('spokenTimes', () => {
  it('times each heard word from where the take starts playing (after the crop), to its heard end', () => {
    const t = take([['Hello', 0.5, 0.9], ['there.', 1, 1.4]], { from: 0.5, to: 2, gain: 1 });
    expect(spokenTimes('**Hello** there.', t)).toEqual([{ i: 0, start: 0, end: 0.4 }, { i: 1, start: 0.5, end: expect.closeTo(0.9) }]);
  });

  it('leaves out words the model didn\'t hear, so they are never lit by a guess', () => {
    const t = take([['the', 0, 0.2], ['cat', 0.3, 0.6], ['sat', 1, 1.3]]);
    expect(spokenTimes('The big cat sat', t).map((w) => w.i)).toEqual([0, 2, 3]);
  });

  it('a take heard before ends were kept: a word lasts until the next heard word', () => {
    const t = take([['one', 0], ['two', 0.5]]);
    expect(spokenTimes('one two', t)).toEqual([{ i: 0, start: 0, end: 0.5 }, { i: 1, start: 0.5, end: 4 }]);
  });

  it('nothing for a take not heard yet', () => {
    expect(spokenTimes('one two', { by: '', at: 1, seconds: 2, text: '' })).toEqual([]);
  });
});

describe('spokenAt', () => {
  const times = [{ i: 0, start: 0, end: 0.4 }, { i: 2, start: 1, end: 1.5 }];
  it('is the word being said, and -1 in a pause', () => {
    expect(spokenAt(times, 0.2)).toBe(0);
    expect(spokenAt(times, 0.7)).toBe(-1);
    expect(spokenAt(times, 1.2)).toBe(2);
    expect(spokenAt(times, 2)).toBe(-1);
  });
});

describe('timingNote', () => {
  const voice = { hearing: '', failed: false };
  it('says timed (help text), being timed, couldn\'t be, or nothing while waiting', () => {
    expect(timingNote(take([['a', 0]]), 'r1', voice)).toEqual({ text: 'Words timed from the take', help: true });
    expect(timingNote(take([]), 'r1', voice)).toBeNull(); // heard, nothing said
    const none = { by: '', at: 1, seconds: 2, text: '' };
    expect(timingNote(none, 'r1', { hearing: 'r1', failed: false })?.busy).toBe(true);
    expect(timingNote(none, 'r1', { hearing: '', failed: true })?.text).toMatch(/aren't lit/);
    expect(timingNote(none, 'r1', voice)).toBeNull();
  });
});

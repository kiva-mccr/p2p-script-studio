import { describe, expect, it } from 'vitest';
import { leaveOutUntaken, outdated, rowLength, takesSpeed, wpm } from '../../src/lib/voice.svelte';
import type { Row } from '../../src/lib/script';

describe('wpm', () => {
  const take = (text: string, seconds: number) => ({ by: 'Sam', at: 0, seconds, text });
  it('is the recorded words a minute over the take', () => {
    expect(wpm(take('one two three four five', 2), 'one two three four five')).toBe(150);
    expect(wpm(take('**Bold** words here', 1.2), '**Bold** words here')).toBe(150);
  });
  it('stays the same when the line is changed after the take', () => {
    expect(wpm(take('one two three four five', 2), 'one two three four five six seven eight nine ten')).toBe(150);
  });
  it('counts the line for a take saved without its text', () => {
    expect(wpm(take('', 2), 'one two three four five')).toBe(150);
  });
  it('is 0 with no words or no length', () => {
    expect(wpm(take('', 3), '')).toBe(0);
    expect(wpm(take('words', 0), 'words')).toBe(0);
  });
});

describe('outdated', () => {
  const take = { by: 'Sam', at: 0, seconds: 2, text: 'Every leaf.' };
  it('is false while the line reads as it did, spaces at the ends aside', () => {
    expect(outdated(take, ' Every leaf. ')).toBe(false);
  });
  it('is true once the line has changed', () => {
    expect(outdated(take, 'Every leaf you see.')).toBe(true);
  });
});

describe('takesSpeed', () => {
  const take = (text: string, seconds: number) => ({ by: 'Sam', at: 0, seconds, text });
  it('is all the takes\' words over all their time', () => {
    expect(takesSpeed({ a: take('one two three four five', 2), b: take('one two three four five six seven', 4) })).toBe(120);
  });
  it('is 0 with no takes, and skips a take with no words', () => {
    expect(takesSpeed({})).toBe(0);
    expect(takesSpeed({ a: take('', 3), b: take('one two', 1) })).toBe(120);
  });
});

describe('rowLength with a length set by hand (SB-30)', () => {
  const row = (id: string, timeline: string, dialogue = ''): Row => ({ type: 'row', id, speaker: '', dialogue, onScreen: '', files: ['assets/a.png'], timeline, note: '', more: '' });
  const none = () => undefined;
  it('uses the script default for silent rows and lets `lasts` win over everything', () => {
    expect(rowLength({}, 150, none, 5)(row('a', '')).seconds).toBe(5);
    expect(rowLength({}, 150, none, 5)(row('b', 'lasts 2 s')).seconds).toBe(2);
    expect(rowLength({}, 60, none)(row('c', 'lasts 7 s', 'one two')).seconds).toBe(7);
    const take = { by: 'Sam', at: 0, seconds: 4, text: 'one two' };
    const long = rowLength({ d: take }, 150, none)(row('d', 'lasts 9 s', 'one two'));
    expect(long).toMatchObject({ seconds: 9, take: true });
  });
});

describe('Export › Video "Left out" (KP-38)', () => {
  const row = (id: string, timeline: string, dialogue = ''): Row => ({ type: 'row', id, speaker: '', dialogue, onScreen: '', files: ['assets/a.png'], timeline, note: '', more: '' });
  const none = () => undefined;
  it('leaves out only rows with dialogue and no take; silent rows and rows set by hand keep their length', () => {
    const take = { by: 'Sam', at: 0, seconds: 4, text: 'one two' };
    const takes = { t: take };
    const left = leaveOutUntaken(takes, rowLength(takes, 60, none, 5));
    expect(left(row('t', '', 'one two')).seconds).toBe(4); // a take
    expect(left(row('d', '', 'one two')).seconds).toBe(0); // dialogue, no take: left out
    expect(left(row('s', '')).seconds).toBe(5); // silent row: its silent length
    expect(left(row('h', 'lasts 3 s', 'one two')).seconds).toBe(3); // set by hand
  });
});
